# Ace Attorney 3DS en español

Página de la traducción de *Phoenix Wright: Ace Attorney Trilogy* para Nintendo 3DS, con español de España y español latino.

**https://radiantdelux.github.io/ace-attorney-3ds/**

La traducción y los programas para instalarla están en [ace-attorney-3ds-es](https://github.com/RadiantDelux/ace-attorney-3ds-es). Si encuentras un error en el juego, usa el formulario de la página.

## Archivos

- `config.js`: fecha de salida, versión, enlaces de descarga y lista de cambios.
- `index.html`: textos de la página.
- `css/estilo.css`: aspecto.
- `js/web.js`: cuenta atrás, descargas y formularios.
- `js/datos.js`: comentarios y reportes, guardados en Firebase.
- `img/` y `fuentes/`: imágenes y letras.

## Probarla en local

```
python3 -m http.server
```

Se abre en `http://localhost:8000`. Para ver cómo queda después de la salida: `http://localhost:8000/?fecha=2027-01-02&listo`.

Los comentarios que se envían desde ahí llegan a la página de verdad. Para hacer pruebas, deja `firebase: {}` en `config.js` y se guardarán solo en el navegador.

## Aviso

Proyecto de fans sin ánimo de lucro, sin relación con Capcom ni Nintendo. *Ace Attorney*, sus personajes y las imágenes del juego son de Capcom.
