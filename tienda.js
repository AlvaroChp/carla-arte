const laminas = new Map([
  ['retrato-ginkgo', 'Entre hojas de ginkgo'],
  ['portada', 'Entre espinas'],
  ['ruinas-nocturnas', 'Las ruinas a medianoche'],
  ['espinas', 'Herbario de espinas'],
  ['busto-clasico', 'Fragmento clásico'],
  ['cuervos', 'Dos cuervos'],
]);
const precios = { A5: 12, A4: 18, A3: 26 };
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
    subtotal += item.cantidad * precios[item.tamano];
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
  document.querySelector('#total-cesta').textContent = unidades ? 'Subtotal ' + moneda.format(subtotal) : '';
}

for (const [archivo, titulo] of laminas) {
  const tarjeta = plantilla.content.cloneNode(true);
  tarjeta.querySelector('img').src = 'assets/' + archivo + '.webp';
  tarjeta.querySelector('h3').textContent = titulo;
  const formulario = tarjeta.querySelector('form');
  const selector = formulario.elements.tamano;
  const precio = formulario.querySelector('output');
  const botonCompra = formulario.querySelector('button');
  const textoCompra = botonCompra.textContent;
  let confirmacionPendiente;
  selector.setAttribute('aria-label', 'Tamaño de ' + titulo);
  const actualizarPrecio = () => { precio.value = moneda.format(precios[selector.value]); };
  selector.addEventListener('change', actualizarPrecio);
  actualizarPrecio();

  formulario.addEventListener('submit', evento => {
    evento.preventDefault();
    const tamano = selector.value;
    const clave = archivo + '-' + tamano;
    const item = cesta.get(clave) || { titulo, tamano, cantidad: 0 };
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

abrirCesta.addEventListener('click', () => dialogoCesta.showModal());
dialogoCesta.querySelector('.cerrar').addEventListener('click', () => dialogoCesta.close());
