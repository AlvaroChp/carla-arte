let borrador = leerBorrador();
let clienteEditor;
let revisionBorrador;
let guardados = Promise.resolve();
const estado = document.querySelector('#estado');
const listaPorfolio = document.querySelector('#lista-porfolio');
const listaTienda = document.querySelector('#lista-tienda');
const altaTienda = document.querySelector('#alta-tienda');
const edicion = document.querySelector('#editar-pieza');
const formPieza = document.querySelector('#form-pieza');
const campos = formPieza.elements;
const venta = document.querySelector('#opciones-venta');
const variantes = document.querySelector('#variantes-pieza');
const errorPieza = document.querySelector('#error-pieza');
const formTamanos = document.querySelector('#tamanos-globales');
const formTextos = document.querySelector('#form-textos');
let piezaActiva;
let arrastrando = false;
let cursorY = null;
let fotogramaScroll = 0;

function desplazarDuranteArrastre() {
  const margen = Math.min(110, window.innerHeight / 4);
  if (cursorY !== null) {
    const arriba = Math.max(0, margen - cursorY);
    const abajo = Math.max(0, cursorY - (window.innerHeight - margen));
    const avance = Math.max(-18, Math.min(18, (abajo - arriba) / 5));
    if (avance) window.scrollBy({ top: avance, behavior: 'instant' });
  }
  fotogramaScroll = requestAnimationFrame(desplazarDuranteArrastre);
}

function detenerArrastre() {
  arrastrando = false;
  cursorY = null;
  cancelAnimationFrame(fotogramaScroll);
}

document.addEventListener('dragover', evento => {
  if (!arrastrando) return;
  evento.preventDefault();
  cursorY = evento.clientY;
});
document.addEventListener('dragleave', evento => {
  if (evento.relatedTarget === null) cursorY = null;
});
document.addEventListener('drop', detenerArrastre);
document.addEventListener('dragend', detenerArrastre);

function guardar(mensaje) {
  if (clienteEditor) {
    const contenido = structuredClone(borrador);
    estado.textContent = 'Guardando borrador compartido…';
    guardados = guardados.catch(() => {}).then(async () => {
      try {
        const { data, error } = await clienteEditor.from('carla_arte_contenido')
          .update({ contenido, revision: revisionBorrador + 1, actualizado: new Date().toISOString() })
          .eq('estado', 'borrador').eq('revision', revisionBorrador).select('revision').maybeSingle();
        if (error) throw error;
        if (!data) throw new Error('El borrador cambió desde otro dispositivo. Exporta tus cambios antes de recargar.');
        revisionBorrador = data.revision;
        estado.textContent = mensaje + ' Borrador compartido guardado.';
      } catch (error) {
        estado.textContent = 'No se pudo guardar en Supabase. ' + error.message;
        throw error;
      }
    });
    guardados.catch(() => {});
    return;
  }
  try {
    localStorage.setItem(claveBorrador, JSON.stringify(borrador));
    estado.textContent = mensaje + ' Borrador guardado.';
  } catch {
    estado.textContent = mensaje + ' El navegador no pudo guardar el borrador. Exporta el archivo antes de cerrar esta página.';
  }
}

function botonAccion(texto, accion) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'boton';
  boton.textContent = texto;
  boton.addEventListener('click', accion);
  return boton;
}

function renderizarLista(lista, elementos, obtenerPieza, esTienda) {
  lista.replaceChildren();
  elementos.forEach((elemento, indice) => {
    const pieza = obtenerPieza(elemento);
    const fila = document.createElement('li');
    fila.className = 'fila-admin';
    const asa = document.createElement('span');
    asa.className = 'asa-admin';
    asa.draggable = true;
    asa.textContent = '⠿';
    asa.title = 'Arrastrar para reordenar';
    asa.setAttribute('aria-hidden', 'true');
    const imagen = new Image();
    imagen.src = imagenPieza(pieza);
    imagen.alt = '';
    const detalle = document.createElement('span');
    detalle.textContent = pieza.titulo;
    const nota = document.createElement('small');
    nota.textContent = (pieza.formato === 'lamina' ? 'Lámina' : 'Tatuaje')
      + (pieza.porfolio === false && !esTienda ? ' · Oculta' : '')
      + (esTienda && pieza.descuento ? ' · −' + pieza.descuento + '%' : '');
    detalle.append(nota);

    function mover(origen, destino) {
      elementos.splice(destino, 0, elementos.splice(origen, 1)[0]);
      guardar('Orden actualizado.');
      mostrarListas();
      lista.children[destino]?.querySelector('button').focus();
    }

    asa.addEventListener('dragstart', evento => {
      evento.dataTransfer.setData('text/plain', lista.id + ':' + indice);
      evento.dataTransfer.effectAllowed = 'move';
      arrastrando = true;
      fotogramaScroll = requestAnimationFrame(desplazarDuranteArrastre);
    });
    fila.addEventListener('dragover', evento => {
      evento.preventDefault();
      fila.classList.add('arrastre-destino');
    });
    fila.addEventListener('dragleave', evento => {
      if (!fila.contains(evento.relatedTarget)) fila.classList.remove('arrastre-destino');
    });
    fila.addEventListener('drop', evento => {
      evento.preventDefault();
      detenerArrastre();
      fila.classList.remove('arrastre-destino');
      const [id, origen] = evento.dataTransfer.getData('text/plain').split(':');
      const posicion = Number(origen);
      if (id === lista.id && Number.isInteger(posicion) && posicion >= 0 && posicion < elementos.length && posicion !== indice) {
        mover(posicion, indice);
      }
    });
    asa.addEventListener('dragend', () => {
      lista.querySelectorAll('.arrastre-destino').forEach(fila => fila.classList.remove('arrastre-destino'));
    });

    const acciones = document.createElement('div');
    acciones.className = 'acciones';
    const subir = botonAccion('↑', () => mover(indice, indice - 1));
    const bajar = botonAccion('↓', () => mover(indice, indice + 1));
    subir.disabled = indice === 0;
    bajar.disabled = indice === elementos.length - 1;
    subir.setAttribute('aria-label', 'Subir ' + pieza.titulo);
    bajar.setAttribute('aria-label', 'Bajar ' + pieza.titulo);
    const quitar = botonAccion(esTienda ? 'Retirar' : 'Eliminar', () => {
      if (!esTienda && !confirm('¿Eliminar «' + pieza.titulo + '» del borrador y retirarla de la tienda?')) return;
      elementos.splice(indice, 1);
      if (!esTienda) borrador.tienda = borrador.tienda.filter(id => id !== pieza.archivo);
      guardar(esTienda ? 'Lámina retirada de la tienda.' : 'Pieza eliminada.');
      mostrarListas();
    });
    acciones.append(botonAccion('Editar', () => editar(pieza)), subir, bajar, quitar);
    fila.append(asa, imagen, detalle, acciones);
    lista.append(fila);
  });
}

function mostrarListas() {
  renderizarLista(listaPorfolio, borrador.piezas, pieza => pieza, false);
  renderizarLista(listaTienda, borrador.tienda, id => borrador.piezas.find(pieza => pieza.archivo === id), true);
  const selector = altaTienda.elements.archivo;
  const disponibles = borrador.piezas.filter(pieza =>
    pieza.formato === 'lamina' && !borrador.tienda.includes(pieza.archivo)
  );
  selector.replaceChildren(...disponibles.map(pieza => new Option(pieza.titulo, pieza.archivo)));
  selector.disabled = !disponibles.length;
  altaTienda.querySelector('button').disabled = selector.disabled;
  const temas = new Set(['Naturaleza', 'Retrato y figura', 'Fantasía oscura', ...borrador.piezas.map(pieza => pieza.tema)]);
  document.querySelector('#temas-admin').replaceChildren(...Array.from(temas, tema => new Option(tema)));
}

function filaTamano(contenedor, tamano = {}) {
  const plantilla = document.querySelector('#fila-tamano');
  const fragmento = plantilla.content.cloneNode(true);
  const fila = fragmento.firstElementChild;
  fila.querySelectorAll('input').forEach(input => { input.value = tamano[input.name] ?? ''; });
  fila.querySelector('button').addEventListener('click', () => fila.remove());
  contenedor.querySelector('.filas-tamanos').append(fragmento);
}

function leerTamanos(contenedor) {
  const filas = [...contenedor.querySelectorAll('.fila-tamano')];
  const tamanos = filas.map(fila => {
    const [nombre, medidas, precio] = fila.querySelectorAll('input');
    return { nombre: nombre.value.trim(), medidas: medidas.value.trim(), precio: precio.valueAsNumber };
  });
  const nombres = new Set(tamanos.map(tamano => tamano.nombre.toLowerCase()));
  if (tamanos.some(tamano => !tamano.nombre) || nombres.size !== tamanos.length) {
    throw new Error('Cada tamaño debe tener un nombre distinto.');
  }
  return tamanos;
}

function mostrarOpcionesVenta() {
  venta.hidden = campos.formato.value !== 'lamina';
  venta.disabled = venta.hidden;
  variantes.hidden = !campos.personalizar.checked;
  variantes.querySelectorAll('input').forEach(input => { input.disabled = venta.hidden || variantes.hidden; });
}

function editar(pieza) {
  piezaActiva = pieza;
  formPieza.reset();
  errorPieza.textContent = '';
  document.querySelector('#titulo-edicion').textContent = pieza ? 'Editar pieza' : 'Añadir pieza';
  campos.titulo.value = pieza?.titulo || '';
  campos.formato.value = pieza?.formato || 'lamina';
  campos.tema.value = pieza?.tema || '';
  campos.alt.value = pieza?.alt || '';
  campos.descripcion.value = pieza?.descripcion || '';
  const imagen = pieza ? (pieza.imagen || imagenPieza(pieza)) : '';
  campos.imagen.value = /^(data:|storage:)/.test(imagen) ? '' : imagen;
  campos.visible.checked = pieza?.porfolio !== false;
  campos.venta.checked = borrador.tienda.includes(pieza?.archivo);
  campos.descuento.value = pieza?.descuento || 0;
  campos.personalizar.checked = Boolean(pieza?.tamanos);
  variantes.querySelector('.filas-tamanos').replaceChildren();
  (pieza?.tamanos ?? borrador.tamanos).forEach(tamano => filaTamano(variantes, tamano));
  mostrarOpcionesVenta();
  edicion.showModal();
}

async function leerImagen(archivo, ruta, anterior) {
  if (archivo) {
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/avif'].includes(archivo.type) || archivo.size > 2_000_000) {
      throw new Error('Usa una imagen PNG, JPG, WebP o AVIF de hasta 2 MB.');
    }
    if (clienteEditor) {
      const ruta = crypto.randomUUID();
      const bucket = clienteEditor.storage.from('carla-arte-obras');
      const { error } = await bucket.upload(ruta, archivo, { contentType: archivo.type });
      if (error) throw error;
      const enlace = await bucket.createSignedUrl(ruta, 3600);
      if (enlace.error) throw enlace.error;
      imagenesSupabase.set('storage:' + ruta, enlace.data.signedUrl);
      return 'storage:' + ruta;
    }
    return new Promise((resolve, reject) => {
      const lector = new FileReader();
      lector.onload = () => resolve(lector.result);
      lector.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      lector.readAsDataURL(archivo);
    });
  }
  const valor = ruta.trim() || anterior;
  if (valor?.startsWith('storage:') && valor === anterior) return valor;
  if (valor && /^(https:\/\/|assets\/|data:image\/(png|jpeg|webp|avif);base64,)/i.test(valor)) return valor;
  throw new Error('Sube una imagen o indica una URL HTTPS o una ruta dentro de assets/.');
}

document.querySelectorAll('[data-panel]').forEach(boton => boton.addEventListener('click', () => {
  document.querySelectorAll('[data-panel]').forEach(opcion => {
    opcion.setAttribute('aria-pressed', opcion === boton);
    document.querySelector('#panel-' + opcion.dataset.panel).hidden = opcion !== boton;
  });
}));

document.querySelector('#nueva-pieza').addEventListener('click', () => editar());
edicion.querySelector('.cerrar').addEventListener('click', () => edicion.close());
campos.formato.addEventListener('change', mostrarOpcionesVenta);
campos.personalizar.addEventListener('change', mostrarOpcionesVenta);
variantes.querySelector('.sumar-tamano').addEventListener('click', () => filaTamano(variantes));
formTamanos.querySelector('.sumar-tamano').addEventListener('click', () => filaTamano(formTamanos));
borrador.tamanos.forEach(tamano => filaTamano(formTamanos, tamano));
altaTienda.addEventListener('submit', evento => {
  evento.preventDefault();
  const id = altaTienda.elements.archivo.value;
  if (!id || borrador.tienda.includes(id)) return;
  const pieza = borrador.piezas.find(item => item.archivo === id);
  if (!(pieza.tamanos ?? borrador.tamanos).length) {
    estado.textContent = 'Añade al menos un tamaño para poner esta lámina a la venta.';
    return;
  }
  borrador.tienda.push(id);
  guardar('Lámina añadida a la tienda.');
  mostrarListas();
});

formPieza.addEventListener('submit', async evento => {
  evento.preventDefault();
  errorPieza.textContent = '';
  evento.submitter.disabled = true;
  try {
    const esLamina = campos.formato.value === 'lamina';
    const enVenta = esLamina && campos.venta.checked;
    const tamanos = esLamina && campos.personalizar.checked ? leerTamanos(variantes) : null;
    const titulo = campos.titulo.value.trim();
    if (!titulo) throw new Error('Escribe el título de la pieza.');
    if (enVenta && !(tamanos ?? borrador.tamanos).length) throw new Error('Añade al menos un tamaño para vender esta lámina.');
    const imagen = await leerImagen(campos.archivo.files[0], campos.imagen.value, piezaActiva && (piezaActiva.imagen || imagenPieza(piezaActiva)));
    const pieza = {
      archivo: piezaActiva?.archivo || 'pieza-' + crypto.randomUUID(),
      titulo, imagen,
      formato: campos.formato.value,
      tema: campos.tema.value.trim(),
      alt: campos.alt.value.trim(),
      descripcion: campos.descripcion.value.trim(),
      porfolio: campos.visible.checked,
      descuento: esLamina ? Number(campos.descuento.value) : 0,
    };
    if (tamanos) pieza.tamanos = tamanos;
    const posicion = borrador.piezas.indexOf(piezaActiva);
    if (posicion === -1) borrador.piezas.push(pieza);
    else borrador.piezas[posicion] = pieza;
    const posicionTienda = borrador.tienda.indexOf(pieza.archivo);
    if (enVenta && posicionTienda === -1) borrador.tienda.push(pieza.archivo);
    if (!enVenta && posicionTienda !== -1) borrador.tienda.splice(posicionTienda, 1);
    guardar('Pieza guardada.');
    mostrarListas();
    edicion.close();
  } catch (error) {
    errorPieza.textContent = error.message;
  } finally {
    evento.submitter.disabled = false;
  }
});

formTamanos.addEventListener('submit', evento => {
  evento.preventDefault();
  try {
    const tamanos = leerTamanos(formTamanos);
    const requiereTamanos = borrador.piezas.some(pieza => borrador.tienda.includes(pieza.archivo) && !pieza.tamanos);
    if (!tamanos.length && requiereTamanos) throw new Error('Las láminas a la venta necesitan al menos un tamaño.');
    borrador.tamanos = tamanos;
    guardar('Tamaños y precios actualizados.');
  } catch (error) {
    estado.textContent = error.message;
  }
});

const nombresTextos = {
  portadaRotulo: 'Portada · nombre y ubicación', portadaTitulo: 'Portada · título',
  portadaCursiva: 'Portada · título en cursiva', portadaDescripcion: 'Portada · descripción',
  portadaPie: 'Portada · ficha de imagen', portadaNota: 'Portada · nota de imagen',
  galeriaTitulo: 'Galería · título', galeriaNota: 'Galería · nota',
  coleccionesTitulo: 'Colecciones · título', coleccionNaturaleza: 'Colección de naturaleza · título',
  coleccionNaturalezaTexto: 'Colección de naturaleza · descripción', coleccionRetrato: 'Colección de retrato · título',
  coleccionRetratoTexto: 'Colección de retrato · descripción', coleccionFantasia: 'Colección de fantasía · título',
  coleccionFantasiaTexto: 'Colección de fantasía · descripción', sobreTitulo: 'Sobre Carla · título',
  biografia: 'Sobre Carla · biografía', contactoTitulo: 'Contacto · título', contactoTexto: 'Contacto · texto',
  tiendaTitulo: 'Tienda · título', tiendaCursiva: 'Tienda · título en cursiva',
  tiendaDescripcion: 'Tienda · descripción', catalogoTitulo: 'Catálogo · título', catalogoNota: 'Catálogo · nota',
  portadaAlt: 'Portada · texto alternativo', pieNota: 'Pie de página · nota', cestaNota: 'Cesta · nota',
};
for (const [clave, nombre] of Object.entries(nombresTextos)) {
  const etiqueta = document.createElement('label');
  etiqueta.textContent = nombre;
  const campo = document.createElement('textarea');
  campo.name = clave;
  campo.value = borrador.textos[clave] ?? contenidoPublicado.textos[clave] ?? '';
  campo.rows = 2;
  etiqueta.append(campo);
  document.querySelector('#campos-textos').append(etiqueta);
}
formTextos.elements.portada.value = /^(data:|storage:)/.test(borrador.portada) ? '' : borrador.portada;
formTextos.elements.instagram.value = borrador.instagram;

formTextos.addEventListener('submit', async evento => {
  evento.preventDefault();
  evento.submitter.disabled = true;
  try {
    const instagram = new URL(formTextos.elements.instagram.value);
    if (instagram.protocol !== 'https:' || !['instagram.com', 'www.instagram.com'].includes(instagram.hostname)) {
      throw new Error('Introduce un enlace HTTPS de Instagram.');
    }
    const portada = await leerImagen(formTextos.elements.archivo.files[0], formTextos.elements.portada.value, borrador.portada);
    borrador.portada = portada;
    borrador.instagram = instagram.href;
    for (const clave of Object.keys(nombresTextos)) borrador.textos[clave] = formTextos.elements[clave].value;
    guardar('Contenido actualizado.');
  } catch (error) {
    estado.textContent = error.message;
  } finally {
    evento.submitter.disabled = false;
  }
});

document.querySelector('#exportar').addEventListener('click', () => {
  const codigo = 'const contenidoPublicado = ' + JSON.stringify(borrador, null, 2) + ';\n';
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(new Blob([codigo], { type: 'text/javascript;charset=utf-8' }));
  enlace.download = 'contenido.js';
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  estado.textContent = 'Archivo exportado. Sustituye contenido.js en el repositorio para publicar.';
});

mostrarListas();

const claveAcceso = 'carla-arte-acceso-demo';
const accesoAdmin = document.querySelector('#acceso-admin');
const zonaAdmin = document.querySelector('#zona-admin');
const formularioAcceso = document.querySelector('#form-acceso');
const errorAcceso = document.querySelector('#error-acceso');

function mostrarAcceso(sesionActiva) {
  accesoAdmin.hidden = sesionActiva;
  zonaAdmin.hidden = !sesionActiva;
}

formularioAcceso.addEventListener('submit', evento => {
  evento.preventDefault();
  const { usuario, contrasena } = formularioAcceso.elements;
  if (usuario.value.trim() !== 'admin' || contrasena.value !== '123') {
    errorAcceso.textContent = 'Usuario o contraseña incorrectos.';
    contrasena.select();
    return;
  }
  sessionStorage.setItem(claveAcceso, 'activa');
  formularioAcceso.reset();
  errorAcceso.textContent = '';
  mostrarAcceso(true);
  document.querySelector('[data-panel="porfolio"]').focus();
});

document.querySelector('#salir-admin').addEventListener('click', async () => {
  if (clienteEditor) {
    try {
      await guardados;
      const { error } = await clienteEditor.auth.signOut({ scope: 'local' });
      if (error) throw error;
      sessionStorage.removeItem(claveAcceso);
      location.reload();
    } catch (error) {
      estado.textContent = 'No se pudo cerrar la sesión. ' + error.message;
    }
    return;
  }
  sessionStorage.removeItem(claveAcceso);
  mostrarAcceso(false);
  formularioAcceso.elements.usuario.focus();
});

mostrarAcceso(sessionStorage.getItem(claveAcceso) === 'activa');

const accesoReal = document.querySelector('#form-acceso-real');
const estadoAccesoReal = document.querySelector('#estado-acceso-real');
const botonPublicar = document.querySelector('#publicar');

async function activarEdicionCompartida() {
  try {
    const cliente = await obtenerSupabase();
    const { data: { session } } = await cliente.auth.getSession();
    if (!session) return;
    const { data: editor, error } = await cliente.from('carla_arte_editores')
      .select('usuario').eq('usuario', session.user.id).maybeSingle();
    if (error) throw error;
    if (!editor) {
      estadoAccesoReal.textContent = 'Esta cuenta no tiene acceso de edición a Carla Arte.';
      return;
    }
    const remoto = await leerContenidoRemoto(cliente, 'borrador');
    await resolverImagenesRemotas(cliente, remoto.contenido);
    clienteEditor = cliente;
    revisionBorrador = remoto.revision;
    borrador = remoto.contenido;
    formTamanos.querySelector('.filas-tamanos').replaceChildren();
    borrador.tamanos.forEach(tamano => filaTamano(formTamanos, tamano));
    for (const clave of Object.keys(nombresTextos)) {
      formTextos.elements[clave].value = borrador.textos[clave] ?? '';
    }
    formTextos.elements.portada.value = /^(data:|storage:)/.test(borrador.portada) ? '' : borrador.portada;
    formTextos.elements.instagram.value = borrador.instagram;
    zonaAdmin.querySelectorAll('a[href$="?borrador"]').forEach(enlace => { enlace.href += '=compartido'; });
    mostrarListas();
    botonPublicar.hidden = false;
    estado.textContent = 'Editando el borrador compartido.';
    mostrarAcceso(true);
  } catch (error) {
    estadoAccesoReal.textContent = 'No se pudo conectar con Supabase. ' + error.message;
  }
}

accesoReal.addEventListener('submit', async evento => {
  evento.preventDefault();
  evento.submitter.disabled = true;
  try {
    const cliente = await obtenerSupabase();
    const { error } = await cliente.auth.signInWithOtp({
      email: accesoReal.elements.correo.value.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: new URL('admin.html', location.href).href },
    });
    if (error) throw error;
    estadoAccesoReal.textContent = 'Consulta tu correo para abrir el enlace de acceso.';
  } catch (error) {
    estadoAccesoReal.textContent = 'No se pudo enviar el enlace. ' + error.message;
  } finally {
    evento.submitter.disabled = false;
  }
});

botonPublicar.addEventListener('click', async () => {
  if (!clienteEditor) return;
  botonPublicar.disabled = true;
  try {
    const pendiente = guardados;
    await pendiente;
    if (pendiente !== guardados) throw new Error('Hay cambios guardándose. Vuelve a pulsar Publicar.');
    const { data, error } = await clienteEditor.rpc('carla_arte_publicar', { revision_esperada: revisionBorrador });
    if (error) throw error;
    if (!data) throw new Error('El borrador cambió desde otro dispositivo. Recarga antes de publicar.');
    estado.textContent = 'Cambios publicados en el porfolio y la tienda.';
  } catch (error) {
    estado.textContent = 'No se pudo publicar. ' + error.message;
  } finally {
    botonPublicar.disabled = false;
  }
});

activarEdicionCompartida();
