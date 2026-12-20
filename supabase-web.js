const urlSupabase = 'https://emoshslkzhypmaxcyumb.supabase.co';
const clavePublicaSupabase = 'sb_publishable_Rz5_W36o0cUvyJbsvRAgog_CY9aZnAc';
const imagenesSupabase = new Map();
let clienteSupabasePendiente;

function obtenerSupabase() {
  clienteSupabasePendiente ??= import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm')
    .then(({ createClient }) => createClient(urlSupabase, clavePublicaSupabase, {
      auth: { flowType: 'pkce', storageKey: 'carla-arte-sesion' },
    }))
    .catch(error => {
      clienteSupabasePendiente = null;
      throw error;
    });
  return clienteSupabasePendiente;
}

async function leerContenidoRemoto(cliente, estado) {
  const { data, error } = await cliente.from('carla_arte_contenido')
    .select('contenido,revision').eq('estado', estado).single();
  if (error) throw error;
  return data;
}

async function resolverImagenesRemotas(cliente, contenido) {
  const rutas = [...new Set([contenido.portada, ...contenido.piezas.map(pieza => pieza.imagen)]
    .filter(ruta => ruta?.startsWith('storage:')).map(ruta => ruta.slice(8)))];
  if (!rutas.length) return;
  const { data, error } = await cliente.storage.from('carla-arte-obras').createSignedUrls(rutas, 3600);
  if (error) throw error;
  for (const imagen of data) {
    if (imagen.signedUrl) imagenesSupabase.set('storage:' + imagen.path, imagen.signedUrl);
  }
}

function rutaImagen(ruta) {
  return imagenesSupabase.get(ruta) || (ruta?.startsWith('storage:') ? '' : ruta);
}
