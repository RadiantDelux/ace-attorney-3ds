// Lo único que hay que tocar en la web.
window.CONFIG = {
  // Hora exacta de salida. El final «-05:00» es la zona horaria.
  salida: '2027-01-01T00:00:00-05:00',
  version: '0.5',

  // Enlaces de descarga. Al llegar la hora, la web espera a que la versión esté publicada en GitHub y entonces los enseña.
  // Si cambia el enlace de «consola», hay que volver a hacer img/qr.svg con ese mismo enlace.
  descargas: {
    paquete: 'https://github.com/RadiantDelux/ace-attorney-3ds-es/releases/download/v0.5/Ace-Attorney-3DS-es-v0.5.zip',   // zip con todo
    windows: 'https://github.com/RadiantDelux/ace-attorney-3ds-es/releases/download/v0.5/Parcheador-Windows.exe',
    linux: 'https://github.com/RadiantDelux/ace-attorney-3ds-es/releases/download/v0.5/Parcheador-Linux',
    consola: 'https://github.com/RadiantDelux/ace-attorney-3ds-es/releases/download/v0.5/Actualizador.cia'    // el del QR
  },

  // Cambios de cada versión, la más nueva primero: { version: '0.5.1', fecha: '10 de enero', cambios: ['…'] }
  novedades: [],

  // Comentarios que no se enseñan en la web: el nombre largo que tienen en Firebase, entre comillas y separados por comas
  ocultos: ['20zerzynh2sws9jnf'],

  // Los 28 iconos nuevos. Solo se puede poner en true con las reglas nuevas ya publicadas en Firebase
  iconosNuevos: false,

  // Comentarios y reportes (Firebase). Vacío = la web los enseña cerrados.
  firebase: { clave: 'AIzaSyC3u1fTDdS512oMGOJuv9PuT51MY4RDsUk', datos: 'https://ace-attorney-13724-default-rtdb.firebaseio.com' }
};
