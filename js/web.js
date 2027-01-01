'use strict';

const config = window.CONFIG;
const $ = (id) => document.getElementById(id);
const crea = (etiqueta, datos = {}) => Object.assign(document.createElement(etiqueta), datos);

const esLocal = /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname);

// Para probar la página en local con otra fecha: ?fecha=2027-01-02
// Con &listo no espera a que la versión esté en GitHub.
const fechaPrueba = esLocal && new URLSearchParams(location.search).get('fecha');
const desfase = fechaPrueba ? new Date(fechaPrueba) - Date.now() : 0;
const ahora = () => Date.now() + desfase;

// --- Cuenta atrás ---

const salida = new Date(config.salida).getTime();
const sinAnimacion = matchMedia('(prefers-reduced-motion: reduce)');
let abierto = false;

function cambiaPaleta(pieza, valor, rotulo) {
  const carta = pieza.firstElementChild;
  const [arriba, abajo] = carta.children;
  const anterior = arriba.textContent;
  if (anterior === valor) return;

  if (rotulo) pieza.lastElementChild.textContent = rotulo;
  carta.querySelectorAll('.cae').forEach((mitad) => mitad.remove());
  arriba.textContent = valor;

  if (anterior === '–' || sinAnimacion.matches || document.hidden) {
    abajo.textContent = valor;
    return;
  }

  // La mitad de abajo enseña el número anterior hasta que cae la nueva
  abajo.textContent = anterior;
  const caeArriba = arriba.cloneNode(true);
  const caeAbajo = abajo.cloneNode(true);
  caeArriba.textContent = anterior;
  caeAbajo.textContent = valor;
  for (const mitad of [caeArriba, caeAbajo]) {
    mitad.classList.add('cae');
    mitad.setAttribute('aria-hidden', 'true');
  }
  caeAbajo.onanimationend = () => {
    abajo.textContent = valor;
    caeArriba.remove();
    caeAbajo.remove();
  };
  carta.append(caeArriba, caeAbajo);
}

function actualizaReloj() {
  const falta = salida - ahora();
  if (falta <= 0) {
    if (!abierto) {
      abierto = true;
      abreDescarga();
    }
    return;
  }

  const total = Math.ceil(falta / 1000);
  const dias = Math.floor(total / 86400);
  const dosCifras = (n) => String(n).padStart(2, '0');
  cambiaPaleta($('cd'), String(dias), dias === 1 ? 'día' : 'días');
  cambiaPaleta($('ch'), dosCifras(Math.floor(total / 3600) % 24));
  cambiaPaleta($('cm'), dosCifras(Math.floor(total / 60) % 60));
  cambiaPaleta($('cs'), dosCifras(total % 60));

  setTimeout(actualizaReloj, 1000 - (ahora() % 1000) + 5);
}

// --- Descarga ---

const nombresDescarga = {
  windows: 'Parcheador para Windows',
  linux: 'Parcheador para Linux',
  consola: 'Actualizador para la consola (.CIA)',
};

async function estadoHttp(url) {
  try {
    return (await fetch(url, { cache: 'no-store' })).status;
  } catch {
    return 0;
  }
}

// Mira si la versión ya está en GitHub. Si GitHub no contesta, se da por publicada.
async function estaPublicada(enlace) {
  const partes = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/releases\/download\/([^/]+)\//.exec(enlace);
  if (!partes || (fechaPrueba && /[?&]listo/.test(location.search))) return true;

  const [, repositorio, version] = partes;
  let estado = await estadoHttp(`https://api.github.com/repos/${repositorio}/releases/tags/${version}`);
  if (estado !== 200 && estado !== 404) {
    // La API limita las consultas por conexión; el README no, y solo se ve con el repositorio público
    estado = await estadoHttp(`https://raw.githubusercontent.com/${repositorio}/main/README.md`);
  }
  return estado !== 404;
}

async function abreDescarga() {
  const descargas = Object.entries(config.descargas).filter(([, url]) => url.startsWith('https://'));
  $('cuenta').hidden = true;
  document.body.classList.add('fuera');

  if (!descargas.length || !(await estaPublicada(descargas[0][1]))) {
    const espera = 'La descarga aparecerá aquí en cuanto esté subida.';
    $('cuando').textContent = espera;
    $('estado').textContent = espera;
    if (descargas.length) setTimeout(abreDescarga, 2 * 60 * 1000);
    return;
  }

  $('cuando').textContent = `Versión ${config.version}, con español de España y español latino.`;
  $('estado').textContent = `Versión ${config.version}. Puede recibir actualizaciones.`;
  $('salida').hidden = false;
  $('botones').hidden = false;
  document.querySelectorAll('.qr').forEach((qr) => {
    qr.hidden = !config.descargas.consola;
  });
  $('botones').replaceChildren(
    ...descargas.map(([tipo, url]) =>
      crea('a', { className: 'boton', href: url, textContent: nombresDescarga[tipo] || tipo }),
    ),
  );
}

// Al tocar el QR se ve en grande; se cierra con el botón, con Escape o tocando fuera
const qrGrande = $('qrgrande');
if (qrGrande) {
  document.querySelectorAll('.ampliar').forEach((boton) => {
    boton.onclick = () => qrGrande.showModal();
  });
  qrGrande.onclick = (evento) => {
    if (evento.target === qrGrande || evento.target.closest('button')) qrGrande.close();
  };
}

function pintaNovedades() {
  if (!config.novedades.length) return;
  $('novedades').hidden = false;
  for (const novedad of config.novedades) {
    const titulo = crea('p');
    titulo.append(crea('strong', { textContent: `Versión ${novedad.version} · ${novedad.fecha}` }));
    const cambios = crea('ul');
    cambios.append(...novedad.cambios.map((cambio) => crea('li', { textContent: cambio })));
    $('lista').append(titulo, cambios);
  }
}

const fechaSalida = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric' }).format(
  salida,
);
const horaSalida = new Intl.DateTimeFormat('es', { hour: 'numeric', minute: '2-digit' }).format(salida);
$('cuando').textContent = `Sale el ${fechaSalida} a las ${horaSalida}, en tu hora local.`;
$('estado').textContent =
  `La descarga se abrirá aquí el ${fechaSalida} a las ${horaSalida}, en tu hora local.`;
$('ev').value = config.version;
pintaNovedades();
actualizaReloj();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !abierto && salida <= ahora()) actualizaReloj();
});

// --- Comentarios ---

const LARGO_COMENTARIO = 400;
const datos = window.abreDatos(config.firebase, esLocal);
const comentarios = new Map();
const porTanda = matchMedia('(max-width: 900px)').matches ? 5 : 30;
let visibles = porTanda;
let repintado = 0;

const formComentario = $('fcom');
const formError = $('ferr');
const iconos = [...document.querySelectorAll('.caras input')].map((opcion) => opcion.value);
const fechaComentario = new Intl.DateTimeFormat('es', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

// El navegador puede tener bloqueado el almacenamiento
function recuerda(clave, valor) {
  try {
    localStorage.setItem(clave, valor);
  } catch {}
}
function recupera(clave) {
  try {
    return localStorage.getItem(clave);
  } catch {
    return null;
  }
}

function desactiva(formulario) {
  for (const campo of formulario.elements) campo.disabled = true;
}

function botonBorrar(id) {
  const boton = crea('button', { type: 'button', className: 'plano', textContent: 'Borrar' });
  boton.onclick = async () => {
    boton.disabled = true;
    try {
      await datos.borra(id);
    } catch (error) {
      boton.disabled = false;
      $('rcom').textContent = error.message;
    }
  };
  return boton;
}

// Campos de un comentario: n nombre, t texto, p icono, h hora, u autor
function pintaComentario([id, comentario]) {
  const icono = iconos.includes(comentario.p) ? comentario.p : 'maya';
  const imagen = crea('img', { className: 'cara', alt: '', src: `img/iconos/${icono}.webp` });

  const nombre = crea('span', { className: 'de' });
  nombre.append(crea('i', { textContent: comentario.n }));

  const pie = crea('small');
  pie.append(
    crea('time', {
      dateTime: new Date(comentario.h).toISOString(),
      textContent: fechaComentario.format(comentario.h),
    }),
  );
  const yo = datos.yo();
  if (yo && comentario.u === yo) pie.append(botonBorrar(id));

  const ficha = crea('li');
  ficha.append(imagen, nombre, crea('p', { textContent: comentario.t }), pie);
  return ficha;
}

function pintaComentarios() {
  const ocultos = config.ocultos || [];
  const lista = [...comentarios]
    .filter(([id, comentario]) => comentario && typeof comentario.t === 'string' && !ocultos.includes(id))
    .sort(([, a], [, b]) => b.h - a.h);

  $('mensajes').replaceChildren(...lista.slice(0, visibles).map(pintaComentario));
  $('vacio').hidden = lista.length > 0 || datos.modo === 'cerrado';
  $('mas').hidden = lista.length <= visibles;
}

// Junta los cambios que llegan seguidos para no pintar la lista cada vez
function pintaLuego() {
  if (repintado) return;
  repintado = setTimeout(() => {
    repintado = 0;
    pintaComentarios();
  }, 60);
}

function recibe(id, contenido) {
  if (id === null) {
    comentarios.clear();
    for (const [clave, comentario] of Object.entries(contenido || {})) comentarios.set(clave, comentario);
  } else if (contenido) {
    comentarios.set(id, contenido);
  } else {
    comentarios.delete(id);
  }
  pintaLuego();
}

function avisaConexion(sinConexion) {
  if (datos.modo === 'cerrado') return;
  $('vacio').textContent = sinConexion
    ? 'Sin conexión con los comentarios. Se reintenta solo.'
    : 'Todavía no hay comentarios.';
}

async function envia(formulario, respuesta, accion, mensaje) {
  const boton = formulario.querySelector('button');
  if (boton.disabled) return false;
  boton.disabled = true;
  respuesta.textContent = 'Enviando…';
  try {
    await accion();
    respuesta.textContent = mensaje;
    return true;
  } catch (error) {
    respuesta.textContent = error.message || 'No se ha podido enviar. Prueba otra vez.';
    return false;
  } finally {
    boton.disabled = false;
  }
}

if (datos.modo === 'prueba') {
  $('modo').hidden = false;
  $('modo').textContent = 'Modo de prueba: los comentarios solo se guardan en este navegador.';
}
if (datos.modo === 'cerrado') {
  desactiva(formComentario);
  desactiva(formError);
  $('modo').hidden = false;
  $('modo').textContent = 'Los comentarios todavía no están abiertos.';
  $('rerr').textContent = 'El formulario todavía no está abierto.';
  $('vacio').hidden = true;
}

$('nombre').value = recupera('aa-nombre') || '';
const iconoGuardado = recupera('aa-icono');
if (iconos.includes(iconoGuardado)) formComentario.elements.p.value = iconoGuardado;

$('mas').onclick = () => {
  visibles += porTanda;
  pintaComentarios();
};
$('texto').oninput = () => {
  $('quedan').textContent = LARGO_COMENTARIO - $('texto').value.length;
};

formComentario.onsubmit = async (evento) => {
  evento.preventDefault();
  const nombre = $('nombre').value.trim();
  const texto = $('texto').value.trim();
  const icono = formComentario.elements.p.value;
  if (!nombre || !texto) {
    $('rcom').textContent = 'Faltan el nombre o el comentario.';
    return;
  }
  if (/https?:|www\./i.test(nombre + texto)) {
    $('rcom').textContent = 'Los comentarios no admiten enlaces.';
    return;
  }

  const publicar = () => datos.comenta(nombre, texto, icono);
  if (!(await envia(formComentario, $('rcom'), publicar, 'Comentario publicado.'))) return;
  recuerda('aa-nombre', nombre);
  recuerda('aa-icono', icono);
  $('texto').value = '';
  $('quedan').textContent = LARGO_COMENTARIO;
  pintaComentarios();
  document.querySelector('.hilo').scrollTop = 0;
};

datos.escucha(recibe, avisaConexion);

// --- Reportar un error ---

formError.onsubmit = async (evento) => {
  evento.preventDefault();
  const reporte = {};
  for (const campo of formError.elements) {
    if (campo.name) reporte[campo.name] = campo.value.trim();
  }
  if (!reporte.detalle) {
    $('rerr').textContent = 'Falta contar qué pasa.';
    return;
  }
  const enviado = await envia(
    formError,
    $('rerr'),
    () => datos.reporta(reporte),
    'Reporte enviado. Gracias.',
  );
  if (enviado) $('edes').value = '';
};

// --- Barra del móvil: marca la sección que se está viendo ---

const accesos = [...document.querySelectorAll('.pulgar a')];
const observador = new IntersectionObserver(
  (entradas) => {
    for (const { target, isIntersecting } of entradas) {
      accesos.find((acceso) => acceso.hash === `#${target.id}`).classList.toggle('aqui', isIntersecting);
    }
  },
  { rootMargin: '-45% 0px -54% 0px' },
);
accesos.forEach((acceso) => observador.observe(document.querySelector(acceso.hash)));
