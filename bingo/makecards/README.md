# Cartones de Bingo Musical

Web sin dependencias para generar e imprimir los cartones.

## Uso

1. Rellena `songs.csv` con una canción por línea:

   ```csv
   titulo,artista,idioma
   Red Descendientes 4,Kylie Cantrall,ESP
   "Hola, Don Pepito",Los Payasos de la Tele,ESP
   ```

   `idioma` es opcional; también se aceptan los CSV antiguos de dos columnas. Puedes poner cualquier etiqueta (por ejemplo, `ESP`, `ENG` o `CAT`); se imprime tal cual. Puedes usar `idioma`, `language` o `lang` como nombre de la columna. También vale `;` como separador (Excel en español). Si un campo contiene el separador, ponlo entre comillas.

2. Abre `index.html` y selecciona `songs.csv`. Si la página se sirve por http, se carga sola.
3. Escribe el título que quieras en **Título de los cartones** (por defecto, «Bingo Musical»). Marca **Mostrar el idioma en los cartones** si quieres que aparezca. Elige cuadrícula, cartones por hoja y número de cartones.
4. Pulsa **Imprimir / Guardar como PDF** (tamaño A4, escala 100 %, márgenes predeterminados).

La cuadrícula de 4 x 3 tiene 4 filas y 3 columnas, con 12 canciones por cartón.

Al final se añade un listado numerado de todas las canciones, ordenadas por idioma y después por título. Incluye los emojis entre el idioma y el título cuando el catálogo los contiene. Las canciones sin idioma aparecen al final. El listado incluye el idioma aunque no se muestre en los cartones y ocupa más de una página si es necesario.

Cuando la web carga automáticamente `songs.csv` o `songsKids.csv` por HTTP aparecen los botones de Spotify y Amazon Music para su lista, y el listado impreso incluye códigos QR para abrirlas. Al seleccionar un CSV manualmente no se muestran enlaces ni códigos QR, aunque el archivo tenga el mismo nombre. Para escuchar las listas necesitas conexión y, según el servicio, una cuenta.

## Cartones infantiles

Marca **Cartones infantiles**. Si la página se sirve por HTTP, se carga automáticamente `songsKids.csv`; si se abre con doble clic, el navegador pide que selecciones el archivo. En cada casilla se muestra el emoji grande y, debajo, el título y el idioma en mayúsculas. El idioma aparece siempre en este formato; no se muestra el artista.

Para activar la carga automática en tu ordenador, ejecuta en esta carpeta `python -m http.server 8000` y abre `http://localhost:8000/` en el navegador.

Para añadir canciones infantiles, usa la columna `emoji` con encabezado:

```csv
titulo,artista,idioma,emoji
El pollito pio,,ESP,🐣
"Estrellita, ¿dónde estás?",,ESP,⭐
```

La columna de artista puede dejarse vacía. Si falta algún emoji, la web indica cuántas canciones no lo tienen. Para volver a los cartones normales, desmarca la opción: se recuperará el catálogo que tenías cargado.

## Código del cartón

Con las mismas canciones, cuadrícula y código se obtienen los mismos cartones. Sirve para reimprimirlos: apunta el código que aparece al pie. Si pides más cartones, los primeros no cambian.

`Lista` identifica las canciones usadas: si cambia, los cartones ya no son los mismos.

## Reparto

No hay dos cartones con el mismo conjunto de canciones, y cada canción aparece un número parecido de veces.

Con `bingo.html`, usa las mismas canciones que etiquetes para el tamaño de la partida: si hay más canciones en los cartones que en la partida, algunas no sonarán.
