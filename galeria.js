sitioListo.then(contenido => {
  if (!contenido) return;
  const piezas = contenido.piezas.filter(pieza => pieza.porfolio !== false);

  const rejilla = document.querySelector('#piezas');
  const dialogo = document.querySelector('#detalle');
  const filtros = document.querySelectorAll('[data-formato]');
  const etiquetas = { tatuaje: 'Tatuaje', lamina: 'Lámina' };
  let formato = 'todo';
  let tema = '';

  function crearPieza(pieza) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'pieza';
    boton.setAttribute('aria-haspopup', 'dialog');

    const imagen = new Image();
    imagen.src = imagenPieza(pieza);
    imagen.alt = '';
    imagen.loading = 'lazy';
    const titulo = document.createElement('strong');
    titulo.textContent = pieza.titulo;
    const categoria = document.createElement('small');
    categoria.textContent = [etiquetas[pieza.formato], pieza.tema].filter(Boolean).join(' · ');
    boton.append(imagen, titulo, categoria);

    boton.addEventListener('click', () => {
      const ampliada = dialogo.querySelector('img');
      ampliada.src = imagen.src;
      ampliada.alt = pieza.alt;
      dialogo.querySelector('h2').textContent = pieza.titulo;
      dialogo.querySelector('p').textContent = categoria.textContent + ' · Pieza de muestra';
      dialogo.showModal();
    });
    return boton;
  }

  function actualizarGaleria() {
    const visibles = piezas.filter(pieza =>
      (formato === 'todo' || pieza.formato === formato) && (!tema || pieza.tema === tema)
    );
    rejilla.replaceChildren(...visibles.map(crearPieza));
    if (!visibles.length) {
      const mensaje = document.createElement('p');
      mensaje.textContent = 'Todavía no hay piezas para esta selección.';
      rejilla.append(mensaje);
    }
    filtros.forEach(boton => boton.setAttribute('aria-pressed', boton.dataset.formato === formato));
    document.querySelector('#tema-activo').hidden = !tema;
    document.querySelector('#nombre-tema').textContent = tema;
    document.querySelector('#resultados').textContent = visibles.length === 1 ? '1 pieza' : visibles.length + ' piezas';
  }

  filtros.forEach(boton => boton.addEventListener('click', () => {
    formato = boton.dataset.formato;
    actualizarGaleria();
  }));

  document.querySelectorAll('[data-abrir]').forEach(enlace => enlace.addEventListener('click', () => {
    formato = enlace.dataset.abrir;
    tema = '';
    actualizarGaleria();
  }));

  const temasExistentes = new Set([...document.querySelectorAll('[data-tema]')].map(enlace => enlace.dataset.tema));
  const temasNuevos = new Set(piezas.map(pieza => pieza.tema).filter(Boolean));
  for (const nombre of temasNuevos) {
    if (temasExistentes.has(nombre)) continue;
    const tarjeta = document.createElement('article');
    tarjeta.className = 'tema';
    const titulo = document.createElement('h3');
    titulo.textContent = nombre;
    const enlace = document.createElement('a');
    enlace.href = '#galeria';
    enlace.dataset.tema = nombre;
    enlace.textContent = 'Ver piezas';
    tarjeta.append(titulo, enlace);
    document.querySelector('.temas').append(tarjeta);
  }

  document.querySelectorAll('[data-tema]').forEach(enlace => enlace.addEventListener('click', () => {
    formato = 'todo';
    tema = enlace.dataset.tema;
    actualizarGaleria();
  }));

  document.querySelector('#quitar-tema').addEventListener('click', () => {
    tema = '';
    actualizarGaleria();
    document.querySelector('[data-formato="' + formato + '"]').focus();
  });

  dialogo.querySelector('button').addEventListener('click', () => dialogo.close());
  actualizarGaleria();
});
