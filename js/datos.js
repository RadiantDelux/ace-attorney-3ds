'use strict';

// Comentarios y reportes sobre Firebase Realtime Database, usando solo su API REST.
// Quien escribe entra con una sesión anónima, sin cuenta.

const guardado = {
  lee(clave) {
    try {
      return JSON.parse(localStorage.getItem(clave));
    } catch {
      return null;
    }
  },
  pon(clave, valor) {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
    } catch {}
  },
};

// Identificador que se ordena por fecha
function nuevoId() {
  const azar = crypto.getRandomValues(new Uint8Array(8));
  return Date.now().toString(36).padStart(9, '0') + Array.from(azar, (n) => (n % 36).toString(36)).join('');
}

// Sin Firebase configurado y fuera de tu equipo: formularios cerrados
function datosCerrados() {
  return { modo: 'cerrado', yo: () => null, escucha() {}, comenta() {}, borra() {}, reporta() {} };
}

// Sin Firebase configurado y en local: todo se queda en el navegador
function datosDePrueba() {
  const COMENTARIOS = 'aa-prueba';
  const REPORTES = 'aa-prueba-reportes';
  let avisa = () => {};

  addEventListener('storage', (evento) => {
    if (evento.key === COMENTARIOS) avisa(null, guardado.lee(COMENTARIOS));
  });

  return {
    modo: 'prueba',
    yo: () => 'yo',
    escucha(recibe) {
      avisa = recibe;
      recibe(null, guardado.lee(COMENTARIOS));
    },
    async comenta(nombre, texto, icono) {
      const todos = guardado.lee(COMENTARIOS) || {};
      const id = nuevoId();
      todos[id] = { n: nombre, t: texto, p: icono, h: Date.now(), u: 'yo' };
      guardado.pon(COMENTARIOS, todos);
      avisa(id, todos[id]);
    },
    async borra(id) {
      const todos = guardado.lee(COMENTARIOS) || {};
      delete todos[id];
      guardado.pon(COMENTARIOS, todos);
      avisa(id, null);
    },
    async reporta(reporte) {
      guardado.pon(REPORTES, [...(guardado.lee(REPORTES) || []), reporte]);
    },
  };
}

function datosDeFirebase(firebase) {
  const base = firebase.datos.replace(/\/+$/, '');
  const urlCuentas = firebase.ident || 'https://identitytoolkit.googleapis.com/v1';
  const urlSesion = firebase.segur || 'https://securetoken.googleapis.com/v1';
  const HORA = { '.sv': 'timestamp' }; // la pone el servidor

  // --- Sesión anónima ---

  let sesion = guardado.lee('aa-sesion');
  let pidiendo = null;

  function guardaSesion(id, pase, renueva, segundos) {
    sesion = { id, pase, renueva, hasta: Date.now() + segundos * 1000 };
    guardado.pon('aa-sesion', sesion);
    return sesion;
  }

  async function renuevaSesion() {
    const respuesta = await fetch(`${urlSesion}/token?key=${firebase.clave}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(sesion.renueva)}`,
    });
    if (respuesta.ok) {
      const d = await respuesta.json();
      return guardaSesion(d.user_id, d.id_token, d.refresh_token, d.expires_in);
    }
    if (respuesta.status >= 500) throw new Error('El servidor no responde. Prueba en un rato.');
    return null;
  }

  async function creaSesion() {
    const respuesta = await fetch(`${urlCuentas}/accounts:signUp?key=${firebase.clave}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ returnSecureToken: true }),
    });
    if (!respuesta.ok) throw new Error('No se ha podido conectar. Prueba en un rato.');
    const d = await respuesta.json();
    return guardaSesion(d.localId, d.idToken, d.refreshToken, d.expiresIn);
  }

  async function buscaSesion() {
    if (sesion && sesion.hasta > Date.now() + 60000) return sesion;
    return (sesion && sesion.renueva && (await renuevaSesion())) || creaSesion();
  }

  function pideSesion() {
    pidiendo ||= buscaSesion().finally(() => {
      pidiendo = null;
    });
    return pidiendo;
  }

  // --- Escritura ---

  // «cambios» recibe el id de quien escribe. Las reglas de la base rechazan a quien va demasiado rápido.
  async function escribe(cambios, siRechaza) {
    try {
      const { id, pase } = await pideSesion();
      const respuesta = await fetch(`${base}/.json?print=silent&auth=${encodeURIComponent(pase)}`, {
        method: 'PATCH',
        body: JSON.stringify(cambios(id)),
      });
      if (respuesta.ok) return;
      const rechazado = respuesta.status === 401 || respuesta.status === 403;
      throw new Error(rechazado ? siRechaza : 'No se ha podido enviar. Prueba en un rato.');
    } catch (error) {
      if (error instanceof TypeError) throw new Error('Parece que no hay conexión. Prueba otra vez.');
      throw error;
    }
  }

  // --- Lectura ---

  let refresca = () => null;

  // Escucha en vivo mientras haya hueco. El plan gratuito admite unas 100 conexiones a la vez:
  // si no da conexión, pregunta cada 30 segundos y sigue intentando entrar en vivo.
  function escucha(recibe, avisaConexion) {
    const cada = firebase.cada || 30000;
    const url = `${base}/comentarios.json?orderBy=${encodeURIComponent('"h"')}&limitToLast=300`;
    let conexion = null;
    let enVivo = false;
    let intentos = 0;
    let consultas = 0;
    let ultimaHora = 0;
    let temporizador = 0;
    let plazo = 0;

    function anotaHora(lista) {
      for (const comentario of Object.values(lista || {})) {
        if (comentario && comentario.h > ultimaHora) ultimaHora = comentario.h;
      }
    }

    function recibeVarios(lista) {
      for (const [id, comentario] of Object.entries(lista || {})) recibe(id, comentario);
    }

    // Casi siempre pide solo lo nuevo; cada 10 veces lo pide todo, para quitar los borrados
    async function consulta(todo) {
      if (enVivo || (document.hidden && !todo)) return;
      const completa = todo || !ultimaHora || consultas % 10 === 0;
      consultas++;
      try {
        const respuesta = await fetch(completa ? url : `${url}&startAt=${ultimaHora + 1}`);
        if (!respuesta.ok) throw new Error(respuesta.status);
        const lista = await respuesta.json();
        if (enVivo) return;
        anotaHora(lista);
        avisaConexion(false);
        if (completa) recibe(null, lista);
        else recibeVarios(lista);
      } catch {
        if (!enVivo) avisaConexion(true);
      }
    }

    function activaRespaldo() {
      if (temporizador) return;
      temporizador = setInterval(() => consulta(false), cada);
      consulta(true);
    }

    function conectado() {
      enVivo = true;
      intentos = 0;
      clearTimeout(plazo);
      clearInterval(temporizador);
      temporizador = 0;
      avisaConexion(false);
    }

    function desconectado() {
      enVivo = false;
      clearTimeout(plazo);
      activaRespaldo();
      if (conexion && conexion.readyState !== EventSource.CLOSED) return;
      conexion = null;
      const espera = Math.min(300000, cada * 2 ** intentos++);
      setTimeout(conecta, espera * (0.7 + Math.random() * 0.6));
    }

    function llegaCambio(evento, esParcial) {
      let cambio;
      try {
        cambio = JSON.parse(evento.data);
      } catch {
        return;
      }
      if (!cambio) return;
      conectado();

      const ruta = cambio.path.split('/').filter(Boolean);
      if (ruta.length === 0) {
        anotaHora(cambio.data);
        if (esParcial) recibeVarios(cambio.data);
        else recibe(null, cambio.data);
      } else if (ruta.length === 1) {
        anotaHora([cambio.data]);
        recibe(ruta[0], cambio.data);
      }
    }

    function conecta() {
      conexion = new EventSource(url);
      clearTimeout(plazo);
      plazo = setTimeout(activaRespaldo, 8000);
      conexion.addEventListener('put', (evento) => llegaCambio(evento, false));
      conexion.addEventListener('patch', (evento) => llegaCambio(evento, true));
      conexion.addEventListener('cancel', () => {
        conexion.close();
        desconectado();
      });
      conexion.onerror = desconectado;
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && temporizador) consulta(false);
    });
    refresca = () => (enVivo ? null : consulta(true));
    conecta();
  }

  return {
    modo: 'vivo',
    yo: () => sesion && sesion.id,
    escucha,
    async comenta(nombre, texto, icono) {
      const id = nuevoId();
      await escribe(
        (autor) => ({
          [`comentarios/${id}`]: { n: nombre, t: texto, p: icono, u: autor, h: HORA },
          [`turnos/${autor}/c`]: HORA,
        }),
        'No se ha publicado. Espera unos segundos entre un comentario y otro.',
      );
      await refresca();
    },
    async borra(id) {
      await escribe(() => ({ [`comentarios/${id}`]: null }), 'No se ha podido borrar.');
      await refresca();
    },
    async reporta(reporte) {
      const id = nuevoId();
      await escribe(
        (autor) => ({
          [`reportes/${id}`]: { ...reporte, u: autor, h: HORA },
          [`turnos/${autor}/r`]: HORA,
        }),
        'No se ha enviado. Espera un minuto entre un reporte y otro.',
      );
    },
  };
}

window.abreDatos = (firebase, esLocal) => {
  if (firebase && firebase.clave && firebase.datos) return datosDeFirebase(firebase);
  return esLocal ? datosDePrueba() : datosCerrados();
};
