const claveBorrador = 'carla-arte-borrador-v1';
function leerBorrador() {
  try {
    return JSON.parse(localStorage.getItem(claveBorrador)) || structuredClone(contenidoPublicado);
  } catch {
    return structuredClone(contenidoPublicado);
  }
}

function imagenPieza(pieza) {
  return pieza.imagen || 'assets/' + encodeURIComponent(pieza.archivo) + '.webp';
}

const contenido = new URLSearchParams(location.search).has('borrador')
  ? leerBorrador() : contenidoPublicado;

document.querySelectorAll('[data-texto]').forEach(nodo => {
  if (Object.hasOwn(contenido.textos, nodo.dataset.texto)) {
    nodo.textContent = contenido.textos[nodo.dataset.texto];
  }
});
const portadaEditable = document.querySelector('[data-portada]');
if (portadaEditable) {
  portadaEditable.src = contenido.portada;
  portadaEditable.alt = contenido.textos.portadaAlt ?? portadaEditable.alt;
}
const instagramEditable = document.querySelector('[data-instagram]');
if (instagramEditable) {
  instagramEditable.href = contenido.instagram;
  const usuario = new URL(instagramEditable.href).pathname.split('/').filter(Boolean)[0];
  if (usuario) instagramEditable.querySelector('[data-usuario]').textContent = '@' + usuario;
}

if (new URLSearchParams(location.search).has('borrador')) {
  document.querySelectorAll('a[href="index.html"], a[href="tienda.html"]').forEach(enlace => {
    enlace.href += '?borrador';
  });
}
