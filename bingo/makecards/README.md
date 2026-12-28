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

Al final se añade un listado de todas las canciones, ordenadas por idioma y después por título. Las canciones sin idioma aparecen al final. El listado incluye el idioma aunque no se muestre en los cartones y ocupa más de una página si es necesario.

## Código del cartón

Con las mismas canciones, cuadrícula y código se obtienen los mismos cartones. Sirve para reimprimirlos: apunta el código que aparece al pie. Si pides más cartones, los primeros no cambian.

`Lista` identifica las canciones usadas: si cambia, los cartones ya no son los mismos.

## Reparto

No hay dos cartones con el mismo conjunto de canciones, y cada canción aparece un número parecido de veces.

Con `bingo.html`, usa las mismas canciones que etiquetes para el tamaño de la partida: si hay más canciones en los cartones que en la partida, algunas no sonarán.
