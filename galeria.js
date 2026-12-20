const piezas = [
  { archivo: 'retrato-ginkgo', titulo: 'Entre hojas de ginkgo', formato: 'lamina', tema: 'Retrato y figura', alt: 'Retrato a puntillismo de una mujer enmarcada por hojas de ginkgo' },
  { archivo: 'golondrinas', titulo: 'Vuelo sobre el lago', formato: 'tatuaje', tema: 'Naturaleza', alt: 'Tatuaje de línea fina con tres golondrinas sobre un lago de montaña' },
  { archivo: 'ruinas-nocturnas', titulo: 'Las ruinas a medianoche', formato: 'lamina', tema: 'Fantasía oscura', alt: 'Ilustración a puntillismo de un castillo en ruinas enmarcado por una ventana' },
  { archivo: 'helecho', titulo: 'Helecho de otoño', formato: 'tatuaje', tema: 'Naturaleza', alt: 'Tatuaje de un tallo de helecho y vainas en la parte superior del brazo' },
  { archivo: 'busto-clasico', titulo: 'Fragmento clásico', formato: 'lamina', tema: 'Retrato y figura', alt: 'Busto clásico femenino dibujado en tinta con sombreado a puntos' },
  { archivo: 'escarabajo', titulo: 'Escarabajo', formato: 'tatuaje', tema: 'Naturaleza', alt: 'Tatuaje de un escarabajo con sombreado a puntillismo en el antebrazo' },
  { archivo: 'polilla', titulo: 'Polilla lunar', formato: 'tatuaje', tema: 'Naturaleza', alt: 'Tatuaje de una polilla negra en el hombro' },
  { archivo: 'espinas', titulo: 'Herbario de espinas', formato: 'lamina', tema: 'Naturaleza', alt: 'Dibujo en tinta de ramas espinosas con flores' },
  { archivo: 'serpiente', titulo: 'La muda', formato: 'tatuaje', tema: 'Naturaleza', alt: 'Tatuaje de una serpiente en el antebrazo' },
  { archivo: 'cuervos', titulo: 'Dos cuervos', formato: 'lamina', tema: 'Fantasía oscura', alt: 'Dos cuervos dibujados en espejo bajo una luna creciente' },
  { archivo: 'ornamento', titulo: 'Flor oscura', formato: 'tatuaje', tema: 'Naturaleza', alt: 'Tatuaje floral ornamental en el brazo' },
  { archivo: 'portada', titulo: 'Entre espinas', formato: 'lamina', tema: 'Naturaleza', alt: 'Serpiente dibujada entre ramas con flores' },
];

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
  imagen.src = 'assets/' + pieza.archivo + '.webp';
  imagen.alt = '';
  imagen.loading = 'lazy';
  const titulo = document.createElement('strong');
  titulo.textContent = pieza.titulo;
  const categoria = document.createElement('small');
  categoria.textContent = etiquetas[pieza.formato] + ' · ' + pieza.tema;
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
    mensaje.textContent = 'Todavía no hay muestras de este formato en la colección.';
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
