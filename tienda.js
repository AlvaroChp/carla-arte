sitioListo.then(contenido => {
  if (!contenido) return;
  const moneda = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
  const cesta = new Map();
  const catalogo = document.querySelector('#catalogo');
  const plantilla = document.querySelector('#plantilla-lamina');
  const dialogoCesta = document.querySelector('#cesta');
  const abrirCesta = document.querySelector('#abrir-cesta');

  function actualizarCesta() {
    const lineas = document.querySelector('#lineas-cesta');
    let unidades = 0;
    let subtotal = 0;
    lineas.replaceChildren();

    for (const [clave, item] of cesta) {
      unidades += item.cantidad;
      subtotal += item.cantidad * item.centimos;
      const fila = document.createElement('li');
      const descripcion = document.createElement('span');
      descripcion.textContent = item.titulo + ' · ' + item.tamano + ' × ' + item.cantidad;
      const quitar = document.createElement('button');
      quitar.type = 'button';
      quitar.className = 'boton';
      quitar.textContent = 'Quitar uno';
      quitar.setAttribute('aria-label', 'Quitar una unidad de ' + item.titulo + ' en ' + item.tamano);
      quitar.addEventListener('click', () => {
        item.cantidad -= 1;
        if (item.cantidad === 0) cesta.delete(clave);
        actualizarCesta();
        const objetivo = lineas.querySelector('button') || dialogoCesta.querySelector('.cerrar');
        objetivo.focus();
      });
      fila.append(descripcion, quitar);
      lineas.append(fila);
    }

    document.querySelector('#cantidad-cesta').textContent = unidades;
    document.querySelector('#cesta-vacia').hidden = unidades > 0;
    document.querySelector('#total-cesta').textContent = unidades ? 'Subtotal ' + moneda.format(subtotal / 100) : '';
  }

  for (const archivo of contenido.tienda) {
    const pieza = contenido.piezas.find(item => item.archivo === archivo && item.formato === 'lamina');
    const tamanos = pieza?.tamanos ?? contenido.tamanos;
    if (!pieza || !tamanos.length) continue;
    const { titulo } = pieza;
    const tarjeta = plantilla.content.cloneNode(true);
    const imagen = tarjeta.querySelector('img');
    imagen.src = imagenPieza(pieza);
    imagen.alt = pieza.alt;
    const descuento = pieza.descuento || 0;
    const etiquetaDescuento = tarjeta.querySelector('.descuento-producto');
    if (descuento > 0) {
      etiquetaDescuento.textContent = '−' + descuento + ' %';
      etiquetaDescuento.hidden = false;
    }
    tarjeta.querySelector('h3').textContent = titulo;
    const formulario = tarjeta.querySelector('form');
    const selector = formulario.elements.tamano;
    const precio = formulario.querySelector('output');
    const botonCompra = formulario.querySelector('button');
    const textoCompra = botonCompra.textContent;
    let confirmacionPendiente;
    selector.setAttribute('aria-label', 'Tamaño de ' + titulo);
    tamanos.forEach(tamano => selector.add(new Option(
      [tamano.nombre, tamano.medidas].filter(Boolean).join(' · ')
    )));
    const precioBase = () => Math.round(tamanos[selector.selectedIndex].precio * 100);
    const precioFinal = () => Math.round(precioBase() * (100 - descuento) / 100);
    const precioAnterior = formulario.querySelector('del');
    const actualizarPrecio = () => {
      precio.value = moneda.format(precioFinal() / 100);
      precioAnterior.hidden = precioFinal() === precioBase();
      precioAnterior.textContent = moneda.format(precioBase() / 100);
    };
    selector.addEventListener('change', actualizarPrecio);
    actualizarPrecio();

    formulario.addEventListener('submit', evento => {
      evento.preventDefault();
      const tamano = selector.value;
      const clave = archivo + '-' + tamano;
      const item = cesta.get(clave) || { titulo, tamano, centimos: precioFinal(), cantidad: 0 };
      item.cantidad += 1;
      cesta.set(clave, item);
      actualizarCesta();
      clearTimeout(confirmacionPendiente);
      botonCompra.textContent = '✓ Añadida a la cesta';
      botonCompra.classList.add('compra-confirmada');
      confirmacionPendiente = setTimeout(() => {
        botonCompra.textContent = textoCompra;
        botonCompra.classList.remove('compra-confirmada');
      }, 2000);
      document.querySelector('#aviso-cesta').textContent =
        item.cantidad + ' × ' + titulo + ' en ' + tamano + ' en la cesta.';
    });
    catalogo.append(tarjeta);
  }

  if (!catalogo.children.length) catalogo.textContent = 'Todav?a no hay l?minas disponibles.';

  abrirCesta.addEventListener('click', () => dialogoCesta.showModal());
  dialogoCesta.querySelector('.cerrar').addEventListener('click', () => dialogoCesta.close());
});
