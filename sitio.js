const claveBorrador = 'carla-arte-borrador-v1';
function leerBorrador() {
  try {
    return JSON.parse(localStorage.getItem(claveBorrador)) || structuredClone(contenidoPublicado);
  } catch {
    return structuredClone(contenidoPublicado);
  }
}

function imagenPieza(pieza) {
  return rutaImagen(pieza.imagen) || 'assets/' + encodeURIComponent(pieza.archivo) + '.webp';
}

async function cargarSitio() {
  const vista = new URLSearchParams(location.search).get('borrador');
  let contenido = contenidoPublicado;
  if (vista !== null && vista !== 'compartido') {
    contenido = leerBorrador();
  } else {
    try {
      const cliente = await obtenerSupabase();
      contenido = (await leerContenidoRemoto(cliente, vista === null ? 'publicado' : 'borrador')).contenido;
      await resolverImagenesRemotas(cliente, contenido);
    } catch (error) {
      console.warn('No se pudo cargar el catálogo de Supabase.', error);
      if (vista === 'compartido') {
        document.querySelector('main').textContent = 'No se pudo abrir el borrador compartido. Comprueba tu sesión en el panel.';
        return null;
      }
    }
  }

  document.querySelectorAll('[data-texto]').forEach(nodo => {
    if (Object.hasOwn(contenido.textos, nodo.dataset.texto)) {
      nodo.textContent = contenido.textos[nodo.dataset.texto];
    }
  });
  const portada = document.querySelector('[data-portada]');
  if (portada) {
    const imagen = rutaImagen(contenido.portada);
    if (imagen) portada.src = imagen;
    portada.alt = contenido.textos.portadaAlt ?? portada.alt;
  }
  const instagram = document.querySelector('[data-instagram]');
  if (instagram) {
    instagram.href = contenido.instagram;
    const usuario = new URL(instagram.href).pathname.split('/').filter(Boolean)[0];
    if (usuario) instagram.querySelector('[data-usuario]').textContent = '@' + usuario;
  }

  if (vista !== null) {
    document.querySelectorAll('a[href="index.html"], a[href="tienda.html"]').forEach(enlace => {
      enlace.href += '?borrador=' + encodeURIComponent(vista);
    });
  }
  return contenido;
}

const sitioListo = document.querySelector('#zona-admin') ? null : cargarSitio();
