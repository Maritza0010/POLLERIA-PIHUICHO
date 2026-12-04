/* =============================================
   PIHUICHO - Sistema de Caja (Versión Final)
   Conectado a MySQL vía PHP API
   ============================================= */

const API_BASE = '../api';

let estado = {
    usuario: null,
    tipoVenta: 'mesa',
    mesaActual: null,
    pisoActual: 1,
    categoriaActual: null,
    pedido: { items: [], subtotal: 0, descuento: 0, costoDelivery: 0, total: 0, notas: '' },
    metodoPago: 'efectivo',
    productos: [],
    categorias: [],
    mesas: []
};

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('login-form').addEventListener('submit', manejarLogin);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'F3') { e.preventDefault(); abrirModalCobro(); }
    });
    const inputMonto = document.getElementById('monto-recibido');
    if (inputMonto) inputMonto.addEventListener('input', calcularVuelto);
});

async function apiGet(endpoint) {
    const res = await fetch(`${API_BASE}/${endpoint}`);
    if (!res.ok) throw new Error(`Error HTTP ${res.status}`);
    return res.json();
}

async function apiPost(endpoint, data) {
    const res = await fetch(`${API_BASE}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`Error HTTP ${res.status}`);
    return res.json();
}

async function manejarLogin(e) {
    e.preventDefault();
    const usuario = document.getElementById('login-usuario').value.trim();
    const password = document.getElementById('login-password').value;

    try {
        const result = await apiPost('login.php', { usuario, password });
        if (result.success) {
            estado.usuario = result.usuario;
            document.getElementById('login-screen').classList.add('hidden');
            document.getElementById('app').classList.remove('hidden');
            document.getElementById('nombre-usuario').textContent = estado.usuario.nombre;
            await iniciarApp();
        } else {
            alert(result.error || 'Usuario o contraseña incorrectos');
        }
    } catch (err) {
        if ((usuario === 'admin' || usuario === 'cajero') && password === 'admin123') {
            estado.usuario = { id: 1, nombre: usuario === 'admin' ? 'Administrador' : 'Cajero', usuario, rol: usuario };
            document.getElementById('login-screen').classList.add('hidden');
            document.getElementById('app').classList.remove('hidden');
            document.getElementById('nombre-usuario').textContent = estado.usuario.nombre;
            await iniciarApp();
        } else {
            alert('No se pudo conectar con el servidor.\nUsa XAMPP o Laragon (no Live Server).');
        }
    }
}

function cerrarSesion() {
    if (confirm('¿Desea cerrar sesión?')) {
        estado.usuario = null;
        limpiarPedido();
        document.getElementById('app').classList.add('hidden');
        document.getElementById('login-screen').classList.remove('hidden');
    }
}

async function iniciarApp() {
    await cargarProductos();
    try {
        const reset = await apiPost('mesas.php', { reiniciar: true });
        if (!reset.success) throw new Error(reset.error || 'No se pudieron liberar las mesas');
    } catch (error) {
        alert(`No se pudieron liberar las mesas al iniciar. Verifique la conexión con el servidor. ${error.message}`);
    }
    await cargarMesas();
    actualizarResumenPedido();
}

async function cargarProductos() {
    try {
        const result = await apiGet('productos.php');
        if (result.success) {
            estado.categorias = result.categorias;
            estado.productos = result.productos.map(p => ({ ...p, precio: parseFloat(p.precio) }));
        }
    } catch (e) {
        estado.categorias = [
            { id: 1, nombre: 'Pollos' }, { id: 2, nombre: 'Bebidas' },
            { id: 3, nombre: 'Extras' }, { id: 4, nombre: 'Combos' }
        ];
        estado.productos = [
            { id: 1, categoria_id: 1, nombre: 'Pollo Entero', precio: 55 },
            { id: 2, categoria_id: 1, nombre: '1/2 Pollo', precio: 30 },
            { id: 3, categoria_id: 1, nombre: '1/4 Pollo', precio: 18 },
            { id: 4, categoria_id: 1, nombre: 'Pechuga a la Parrilla', precio: 22 },
            { id: 5, categoria_id: 1, nombre: 'Pierna / Muslo', precio: 15 },
            { id: 6, categoria_id: 2, nombre: 'Inca Kola 1.5L', precio: 8 },
            { id: 7, categoria_id: 2, nombre: 'Coca Cola 1.5L', precio: 8 },
            { id: 8, categoria_id: 2, nombre: 'Jarra Chicha Morada', precio: 12 },
            { id: 9, categoria_id: 2, nombre: 'Jarra Maracuyá', precio: 12 },
            { id: 10, categoria_id: 2, nombre: 'Agua Personal', precio: 2.5 },
            { id: 11, categoria_id: 2, nombre: 'Cerveza Pilsen', precio: 8 },
            { id: 12, categoria_id: 3, nombre: 'Porción Papas Fritas', precio: 8 },
            { id: 13, categoria_id: 3, nombre: 'Ensalada', precio: 6 },
            { id: 14, categoria_id: 3, nombre: 'Arroz', precio: 4 },
            { id: 15, categoria_id: 3, nombre: 'Extra Ají', precio: 1 },
            { id: 16, categoria_id: 3, nombre: 'Extra Mayonesa', precio: 1 },
            { id: 17, categoria_id: 4, nombre: 'Combo 1/4 + Papas + Bebida', precio: 28 },
            { id: 18, categoria_id: 4, nombre: 'Combo 1/2 + Papas + Bebida', precio: 42 },
            { id: 19, categoria_id: 4, nombre: 'Combo Entero + Papas + Jarra', precio: 75 }
        ];
    }
    renderCategorias();
    renderProductos();
}

async function cargarMesas() {
    try {
        const result = await apiGet('mesas.php');
        if (result.success) estado.mesas = result.mesas;
    } catch (e) {
        estado.mesas = [
            { id: 1, codigo: 'A1', piso: 1, estado: 'libre' },
            { id: 2, codigo: 'A2', piso: 1, estado: 'libre' },
            { id: 3, codigo: 'A3', piso: 1, estado: 'libre' },
            { id: 4, codigo: 'B1', piso: 1, estado: 'libre' },
            { id: 5, codigo: 'B2', piso: 1, estado: 'libre' },
            { id: 6, codigo: 'C1', piso: 1, estado: 'libre' },
            { id: 7, codigo: 'A1', piso: 2, estado: 'libre' },
            { id: 8, codigo: 'B1', piso: 2, estado: 'libre' },
            { id: 9, codigo: 'C1', piso: 2, estado: 'libre' },
            { id: 10, codigo: 'A1', piso: 3, estado: 'libre' },
            { id: 11, codigo: 'B1', piso: 3, estado: 'libre' },
            { id: 12, codigo: 'C1', piso: 3, estado: 'libre' }
        ];
    }
    renderMesas();
}

function cambiarPiso(piso) {
    estado.pisoActual = piso;
    document.querySelectorAll('.piso-tab').forEach(tab => {
        tab.classList.toggle('active', parseInt(tab.dataset.piso) === piso);
    });
    renderMesas();
}

function renderMesas() {
    const grid = document.getElementById('mesas-grid');
    const mesasPiso = estado.mesas.filter(m => parseInt(m.piso) === estado.pisoActual);
    grid.innerHTML = mesasPiso.map(mesa => `
        <div class="mesa-card ${mesa.estado} ${estado.mesaActual && estado.mesaActual.id == mesa.id ? 'selected' : ''}" onclick="seleccionarMesa(${mesa.id})">
            ${mesa.codigo}<span class="capacidad">${mesa.estado}</span>
        </div>
    `).join('');
}

async function seleccionarMesa(id) {
    const mesa = estado.mesas.find(m => m.id == id);
    if (!mesa) return;
    if (estado.mesaActual && estado.mesaActual.id == mesa.id) return;

    try {
        const result = await apiPost('mesas.php', {
            cambiar: true,
            mesa_anterior_id: estado.mesaActual ? estado.mesaActual.id : null,
            mesa_nueva_id: mesa.id
        });
        if (!result.success) throw new Error(result.error || 'No se pudo cambiar de mesa');

        if (estado.mesaActual) estado.mesaActual.estado = 'libre';
        mesa.estado = 'ocupada';
        estado.mesaActual = mesa;
        estado.tipoVenta = 'mesa';
        document.getElementById('linea-delivery').classList.add('hidden');
        estado.pedido.costoDelivery = 0;
        document.querySelectorAll('.tipo-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.tipo === 'mesa'));
        document.getElementById('info-mesa').textContent = `P${mesa.piso}-${mesa.codigo}`;
        document.getElementById('info-estado').textContent = 'Ocupada';
        actualizarResumenPedido();
        renderMesas();
    } catch (error) {
        alert(`No se pudo cambiar de mesa: ${error.message}`);
    }
}

async function cambiarTipoVenta(tipo) {
    if (tipo !== 'mesa' && estado.mesaActual) {
        try {
            const result = await apiPost('mesas.php', { id: estado.mesaActual.id, estado: 'libre' });
            if (!result.success) throw new Error(result.error || 'No se pudo liberar la mesa');
            estado.mesaActual.estado = 'libre';
            estado.mesaActual = null;
            renderMesas();
        } catch (error) {
            alert(`No se pudo liberar la mesa: ${error.message}`);
            return;
        }
    }
    estado.tipoVenta = tipo;
    document.querySelectorAll('.tipo-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.tipo === tipo));
    if (tipo !== 'mesa') {
        document.getElementById('info-mesa').textContent = tipo === 'llevar' ? 'Para Llevar' : 'Delivery';
        document.getElementById('info-estado').textContent = 'Nuevo pedido';
    } else if (!estado.mesaActual) {
        document.getElementById('info-mesa').textContent = '—';
        document.getElementById('info-estado').textContent = 'Sin pedido';
    }
    const linea = document.getElementById('linea-delivery');
    if (tipo === 'delivery') {
        linea.classList.remove('hidden');
        estado.pedido.costoDelivery = 5.00;
    } else {
        linea.classList.add('hidden');
        estado.pedido.costoDelivery = 0;
    }
    actualizarResumenPedido();
}

function renderCategorias() {
    const bar = document.getElementById('categorias-bar');
    bar.innerHTML = estado.categorias.map((cat, i) => `
        <button class="cat-btn ${i === 0 ? 'active' : ''}" onclick="filtrarCategoria(${cat.id}, this)">${cat.nombre}</button>
    `).join('');
    if (estado.categorias.length) estado.categoriaActual = estado.categorias[0].id;
}

function filtrarCategoria(id, btn) {
    estado.categoriaActual = id;
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderProductos();
}

function renderProductos() {
    const grid = document.getElementById('productos-grid');
    const productos = estado.productos.filter(p => p.categoria_id == estado.categoriaActual);
    grid.innerHTML = productos.map(p => {
        const imagen = obtenerImagenProducto(p);
        return `
            <div class="producto-card" onclick="agregarProducto(${p.id})">
                <div class="nombre">${p.nombre}</div>
                ${imagen ? `<img class="imagen-producto" src="${imagen}" alt="Imagen referencial de ${p.nombre}" loading="lazy">` : ''}
                <div class="precio">S/ ${parseFloat(p.precio).toFixed(2)}</div>
            </div>
        `;
    }).join('');
}

function obtenerImagenProducto(producto) {
    const imagenes = {
        polloentero: 'img/productos/enteropollo.png',
        '12pollo': 'img/productos/mediopollo.png',
        '14pollo': 'img/productos/cuartopollo.png',
        pechugaalaparrilla: 'img/productos/pechuga.png',
        piernamuslo: 'img/productos/muslopollo.png',
        incakola15l: 'img/productos/inkacola.png',
        cocacola15l: 'img/productos/cocacola.png',
        jarrachichamorada: 'img/productos/chichamorada.png',
        jarramaracuya: 'img/productos/maracuya.png',
        aguapersonal: 'img/productos/agua.png',
        cervezapilsen: 'img/productos/cerveza.png',
        porcionpapasfritas: 'img/productos/papasfritas.png',
        ensalada: 'img/productos/ensalada.png',
        arroz: 'img/productos/arroz.png',
        extraaji: 'img/productos/aji.png',
        extramayonesa: 'img/productos/mayonesa.png',
        combo14pollopapasbebida: 'img/productos/combouncuarto.png',
        combo12pollopapasbebida: 'img/productos/combomedio.png',
        combopolloenteropapasjarra: 'img/productos/combopolloentero.png'
    };
    const nombre = producto.nombre.toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '');
    return imagenes[nombre] || '';
}

function agregarProducto(id) {
    const producto = estado.productos.find(p => p.id == id);
    if (!producto) return;
    const existente = estado.pedido.items.find(i => i.producto_id == id);
    if (existente) {
        existente.cantidad += 1;
        existente.subtotal = existente.cantidad * existente.precio_unitario;
    } else {
        estado.pedido.items.push({
            producto_id: producto.id,
            nombre: producto.nombre,
            cantidad: 1,
            precio_unitario: parseFloat(producto.precio),
            subtotal: parseFloat(producto.precio)
        });
    }
    actualizarResumenPedido();
}

function cambiarCantidad(index, delta) {
    const item = estado.pedido.items[index];
    if (!item) return;
    item.cantidad += delta;
    if (item.cantidad <= 0) estado.pedido.items.splice(index, 1);
    else item.subtotal = item.cantidad * item.precio_unitario;
    actualizarResumenPedido();
}

function eliminarItem(index) {
    estado.pedido.items.splice(index, 1);
    actualizarResumenPedido();
}

function limpiarPedido() {
    estado.pedido = { items: [], subtotal: 0, descuento: 0, costoDelivery: estado.tipoVenta === 'delivery' ? 5 : 0, total: 0, notas: '' };
    actualizarResumenPedido();
}

function actualizarResumenPedido() {
    estado.pedido.subtotal = estado.pedido.items.reduce((s, i) => s + i.subtotal, 0);
    estado.pedido.total = estado.pedido.subtotal - estado.pedido.descuento + estado.pedido.costoDelivery;
    const cont = document.getElementById('pedido-items');
    if (!estado.pedido.items.length) {
        cont.innerHTML = `<p style="text-align:center;color:#999;margin-top:40px;"><i class="fas fa-cart-plus" style="font-size:2rem;"></i><br>Agregue productos</p>`;
    } else {
        cont.innerHTML = estado.pedido.items.map((item, i) => `
            <div class="pedido-item">
                <div class="cant-control">
                    <button class="cant-btn" onclick="cambiarCantidad(${i},-1)">−</button>
                    <span style="font-weight:700;min-width:20px;text-align:center;">${item.cantidad}</span>
                    <button class="cant-btn" onclick="cambiarCantidad(${i},1)">+</button>
                </div>
                <div class="info"><div class="nombre">${item.nombre}</div><div class="precio-unit">S/ ${item.precio_unitario.toFixed(2)}</div></div>
                <div class="subtotal">S/ ${item.subtotal.toFixed(2)}</div>
                <button class="btn-eliminar" onclick="eliminarItem(${i})"><i class="fas fa-times"></i></button>
            </div>
        `).join('');
    }
    document.getElementById('subtotal').textContent = `S/ ${estado.pedido.subtotal.toFixed(2)}`;
    document.getElementById('descuento').textContent = `S/ ${estado.pedido.descuento.toFixed(2)}`;
    document.getElementById('costo-delivery').textContent = `S/ ${estado.pedido.costoDelivery.toFixed(2)}`;
    document.getElementById('total').textContent = `S/ ${estado.pedido.total.toFixed(2)}`;
}

function abrirModalCobro() {
    if (!estado.pedido.items.length) { alert('Agregue al menos un producto'); return; }
    document.getElementById('cobro-total').textContent = `S/ ${estado.pedido.total.toFixed(2)}`;
    document.getElementById('monto-recibido').value = estado.pedido.total.toFixed(2);
    document.getElementById('vuelto').textContent = 'S/ 0.00';
    document.getElementById('datos-delivery').classList.toggle('hidden', estado.tipoVenta !== 'delivery');
    seleccionarPago('efectivo');
    document.getElementById('modal-cobro').classList.add('active');
}

function seleccionarPago(metodo) {
    estado.metodoPago = metodo;
    document.querySelectorAll('.pago-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.pago === metodo));
    document.getElementById('grupo-efectivo').style.display = metodo === 'efectivo' ? 'block' : 'none';
}

function calcularVuelto() {
    const recibido = parseFloat(document.getElementById('monto-recibido').value) || 0;
    document.getElementById('vuelto').textContent = `S/ ${Math.max(0, recibido - estado.pedido.total).toFixed(2)}`;
}

async function confirmarCobro() {
    let clienteNombre = 'Cliente General', clienteTelefono = '', clienteDireccion = '';
    if (estado.tipoVenta === 'delivery') {
        clienteNombre = document.getElementById('cliente-nombre').value || 'Cliente Delivery';
        clienteTelefono = document.getElementById('cliente-telefono').value;
        clienteDireccion = document.getElementById('cliente-direccion').value;
        estado.pedido.costoDelivery = parseFloat(document.getElementById('input-delivery').value) || 0;
        estado.pedido.total = estado.pedido.subtotal - estado.pedido.descuento + estado.pedido.costoDelivery;
    }

    if (estado.metodoPago === 'efectivo') {
        const recibido = parseFloat(document.getElementById('monto-recibido').value) || 0;
        if (recibido < estado.pedido.total) { alert('Monto insuficiente'); return; }
    }

    const payload = {
        tipo_venta: estado.tipoVenta,
        mesa_id: estado.mesaActual ? estado.mesaActual.id : null,
        cliente_nombre: clienteNombre,
        cliente_telefono: clienteTelefono,
        cliente_direccion: clienteDireccion,
        subtotal: estado.pedido.subtotal,
        descuento: estado.pedido.descuento,
        costo_delivery: estado.pedido.costoDelivery,
        total: estado.pedido.total,
        metodo_pago: estado.metodoPago,
        usuario_id: estado.usuario.id,
        turno: 'Mañana',
        notas: estado.pedido.notas,
        items: estado.pedido.items
    };

    try {
        const result = await apiPost('pedidos.php', payload);
        if (result.success) {
            generarBoleta({ numero: result.numero_comprobante, cliente: clienteNombre });
            cerrarModal('modal-cobro');
            if (estado.mesaActual) { estado.mesaActual.estado = 'libre'; renderMesas(); }
            estado.mesaActual = null;
            setTimeout(() => { window.print(); limpiarPedido();
                document.getElementById('info-mesa').textContent = '—';
                document.getElementById('info-estado').textContent = 'Sin pedido';
            }, 300);
        } else {
            alert('Error: ' + (result.error || 'Desconocido'));
        }
    } catch (err) {
        alert(`No se pudo registrar el cobro. Verifique la conexión e inténtelo nuevamente. ${err.message}`);
    }
}

function generarBoleta(datos) {
    const ahora = new Date();
    document.getElementById('bol-numero').textContent = datos.numero;
    document.getElementById('bol-fecha').textContent = ahora.toLocaleDateString('es-PE') + ' ' + ahora.toLocaleTimeString('es-PE', {hour:'2-digit', minute:'2-digit'});
    document.getElementById('bol-cajero').textContent = estado.usuario.nombre;
    document.getElementById('bol-turno').textContent = 'Mañana';
    document.getElementById('bol-tipo').textContent = { mesa: 'Mesa', llevar: 'Para Llevar', delivery: 'Delivery' }[estado.tipoVenta];
    document.getElementById('bol-cliente').textContent = datos.cliente;
    document.getElementById('bol-pago').textContent = estado.metodoPago.toUpperCase();
    document.getElementById('bol-items').innerHTML = estado.pedido.items.map(item =>
        `<tr><td>${item.nombre}</td><td style="text-align:center;">${item.cantidad}</td><td class="derecha">${item.subtotal.toFixed(2)}</td></tr>`
    ).join('');
    document.getElementById('bol-subtotal').textContent = 'S/ ' + estado.pedido.subtotal.toFixed(2);
    document.getElementById('bol-descuento').textContent = 'S/ ' + estado.pedido.descuento.toFixed(2);
    document.getElementById('bol-total').textContent = 'S/ ' + estado.pedido.total.toFixed(2);
    if (estado.pedido.costoDelivery > 0) {
        document.getElementById('bol-fila-delivery').style.display = '';
        document.getElementById('bol-delivery').textContent = 'S/ ' + estado.pedido.costoDelivery.toFixed(2);
    } else {
        document.getElementById('bol-fila-delivery').style.display = 'none';
    }
}

function cerrarModal(id) { document.getElementById(id).classList.remove('active'); }

function abrirModalNotas() {
    const nota = prompt('Nota para el pedido:', estado.pedido.notas || '');
    if (nota !== null) estado.pedido.notas = nota;
}

async function abrirCajaES() {
    const tipo = prompt('Tipo de movimiento:\n1 = Entrada\n2 = Salida\n\nEscribe 1 o 2:');
    if (!tipo) return;
    const tipoMov = tipo === '1' ? 'entrada' : (tipo === '2' ? 'salida' : null);
    if (!tipoMov) { alert('Opción inválida'); return; }
    const concepto = prompt('Concepto / Descripción:');
    if (!concepto) return;
    const monto = parseFloat(prompt('Monto (S/):'));
    if (!monto || monto <= 0) { alert('Monto inválido'); return; }

    try {
        const result = await apiPost('caja.php', { tipo: tipoMov, concepto, monto, usuario_id: estado.usuario.id });
        if (result.success) alert(`✅ ${tipoMov.toUpperCase()} registrada: S/ ${monto.toFixed(2)}\n${concepto}`);
        else alert('Error: ' + result.error);
    } catch (e) {
        alert('No se pudo registrar. Usa XAMPP o Laragon.');
    }
}

async function buscarPedido() {
    const q = prompt('Buscar por número de boleta o nombre del cliente:');
    if (q === null) return;
    try {
        const result = await apiGet(`pedidos.php?q=${encodeURIComponent(q)}`);
        if (result.success && result.pedidos.length) {
            let msg = `Se encontraron ${result.pedidos.length} pedido(s):\n\n`;
            result.pedidos.slice(0, 8).forEach(p => {
                msg += `N° ${p.numero_comprobante} | ${p.tipo_venta} | S/ ${parseFloat(p.total).toFixed(2)} | ${p.cliente_nombre}\n`;
            });
            alert(msg);
        } else alert('No se encontraron pedidos.');
    } catch (e) {
        alert('No se pudo buscar. Usa XAMPP o Laragon (no Live Server).');
    }
}

function abrirReportes() {
    document.getElementById('modal-reportes').classList.add('active');
    generarReporte();
}

async function generarReporte() {
    const periodo = document.getElementById('filtro-periodo').value;
    const tipo = document.getElementById('filtro-tipo').value;
    const pago = document.getElementById('filtro-pago').value;
    try {
        const result = await apiGet(`reportes.php?periodo=${periodo}&tipo=${tipo}&pago=${pago}`);
        if (result.success) {
            const r = result.resumen;
            document.getElementById('rep-total-ventas').textContent = 'S/ ' + parseFloat(r.total_ventas).toFixed(2);
            document.getElementById('rep-cantidad').textContent = r.cantidad;
            document.getElementById('rep-ticket-prom').textContent = 'S/ ' + parseFloat(r.ticket_promedio).toFixed(2);
            const tbody = document.getElementById('tabla-reportes-body');
            tbody.innerHTML = result.pedidos.length ? result.pedidos.map(v => `
                <tr>
                    <td>${v.numero_comprobante}</td>
                    <td>${new Date(v.creado_en).toLocaleString('es-PE')}</td>
                    <td><span class="badge badge-${v.tipo_venta}">${v.tipo_venta}</span></td>
                    <td>${v.metodo_pago.toUpperCase()}</td>
                    <td><strong>S/ ${parseFloat(v.total).toFixed(2)}</strong></td>
                </tr>
            `).join('') : '<tr><td colspan="5" style="text-align:center;color:#999;">No hay resultados</td></tr>';
        }
    } catch (e) {
        document.getElementById('tabla-reportes-body').innerHTML =
            '<tr><td colspan="5" style="text-align:center;color:#999;">Usa XAMPP/Laragon para ver reportes reales</td></tr>';
    }
}
