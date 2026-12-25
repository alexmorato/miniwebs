# TapSongs

Web estática para cantar siguiendo una secuencia de notas. El usuario controla el ritmo: cada pulsación toca una nota, que se mantiene mientras el botón está pulsado y se silencia al soltar.

No necesita backend, base de datos, frameworks ni archivos de audio. Las notas se sintetizan en el navegador y la sesión se guarda en `localStorage`.

## Funciones

### Cantar

La página [index.html](index.html) permite:

- Seleccionar una canción del repertorio.
- Elegir el sonido: cuadrada (por defecto), senoidal, triangular, diente de sierra, mixto o campana sintetizada.
- Tocar la siguiente nota con un botón grande, pensado para móvil.
- Mantener la nota con el dedo, el ratón o las teclas espacio/Intro cuando el botón tiene el foco.
- Consultar el título de la canción, la sección actual y la posición en la secuencia.
- Ver un carrusel con hasta tres notas anteriores, la actual y tres siguientes. En los extremos hay posiciones vacías; no se muestra toda la canción.
- Volver al principio y regular el volumen.
- Recuperar la canción seleccionada, la siguiente nota y el volumen al recargar.

Sin canción seleccionada se utiliza la escala:

```text
DO4 RE4 MI4 FA4 SOL4 LA4 SI4 DO5
```

Las secciones se recorren en el orden del JSON. Después de la última nota, **la siguiente pulsación vuelve a la primera**. Las notas repetidas requieren pulsaciones independientes y se vuelven a atacar.

Mientras suena, el botón muestra la nota que se está tocando. Al soltar muestra la próxima; el carrusel conserva como referencia la última nota tocada. Al recargar, la referencia pasa a ser la próxima nota.

#### Enlaces directos

Se pueden añadir parámetros a la URL de `index.html`:

- `?song=marimorena` selecciona la canción por su `id` en el catálogo y la prepara desde la primera nota, conservando el volumen.
- `?minimal` abre el modo móvil con la canción guardada en la sesión, o la escala si no hay ninguna.
- `?song=marimorena&minimal` selecciona la canción y abre directamente el modo móvil. Otros ejemplos: `song=campanas-de-belen` y `song=noche-de-paz`.
- `?tune=cuadrada` selecciona el sonido. Valores disponibles: `cuadrada`, `senoidal`, `triangular`, `sierra`, `mixto` y `campana`.
- `?song=marimorena&tune=cuadrada&minimal` combina canción, sonido y modo móvil.

`minimal` se activa por su presencia, independientemente de su valor. Sin parámetros se recupera la sesión habitual y el sonido guardado. Un sonido o `id` no válido muestra un error y no redirige. Si la canción no aparece porque existe una copia local antigua, puede restaurarse el repertorio original desde Admin; exporta antes los cambios que quieras conservar. La selección se guarda en este navegador; no se inicia audio automáticamente.

### Modo móvil mínimo

Desde Cantar, el enlace «Modo móvil» abre [minimal.html](minimal.html):

- Un botón ocupa todo el ancho y la altura disponible, salvo una pequeña franja inferior.
- El botón muestra la canción, la sección y la nota; no hay cabecera, carrusel ni controles de configuración.
- Mantener y soltar funciona igual que en Cantar, también con espacio/Intro.
- El botón «Reiniciar» de la franja inferior silencia cualquier nota y prepara la primera nota de la canción, sin tocarla automáticamente.
- El enlace «Volver» de la franja inferior regresa a Cantar, no retrocede una nota.
- Se comparte la canción seleccionada, el repertorio local, el volumen y el sonido, pero al entrar o recargar Modo móvil la canción empieza desde cero. No empieza a sonar automáticamente.
- El progreso se guarda después de cada nota y Cantar lo recupera al volver, también si el navegador restaura una página desde su caché de navegación. Volver a entrar en Modo móvil reinicia de nuevo la canción.

La altura se adapta al área visible del navegador (`100dvh`) y se respetan las zonas seguras del móvil. No se solicita pantalla completa nativa. Para cambiar de canción, sonido o volumen hay que volver a Cantar.

### Administrar canciones

La página [admin.html](admin.html) ofrece un editor visual para:

- Crear y eliminar canciones.
- Modificar sus títulos.
- Añadir, eliminar y reordenar secciones.
- Editar las notas de cada sección, separadas por espacios, comas o punto y coma.
- Validar y guardar el repertorio en este navegador.
- Importar un JSON y exportar el repertorio editado.
- Restaurar el repertorio original publicado.

No se almacenan letras de canciones, solo identificadores, títulos de canciones/secciones y notas.

**Editar no guarda automáticamente.** Los cambios quedan en memoria hasta pulsar «Guardar en este navegador». La página avisa de cambios pendientes y solicita confirmación al salir. Importar tampoco guarda: hay que pulsar Guardar después. Exportar descarga el borrador validado, pero no lo guarda en `localStorage`.

El administrador no modifica archivos del servidor ni requiere autenticación: solo edita la copia del navegador del usuario.

### Probar notas

La página [notes.html](notes.html) muestra **60 notas**, agrupadas por octavas 2 a 6:

- Doce notas por octava: naturales y sostenidos.
- El mismo funcionamiento de pulsar, mantener y soltar.
- Nombre y frecuencia en hercios de la nota que está sonando.
- Control de volumen con persistencia local.

Los bemoles se pueden introducir en el administrador, aunque la página de prueba representa las alturas equivalentes mediante sostenidos.

Para comparar los seis sonidos, abre [test.html](test.html). Esta página usa el mismo motor, pero no cambia el sonido seleccionado para las canciones. La página Probar notas sigue usando una onda senoidal.

## Ejecutar la web

Requisitos: un navegador moderno con módulos JavaScript, Web Audio y `localStorage`. Para desarrollo local puede utilizarse Python 3:

```powershell
python -m http.server 8000 --directory "D:\GIT\alex\miniwebs\tapsongs"
```

Abrir **http://localhost:8000**.

No abrir las páginas con doble clic mediante `file://`: la carga de módulos y del JSON necesita un servidor HTTP.

Para probar desde el móvil, conectar ambos dispositivos a la misma red y abrir `http://IP-DEL-PC:8000`. El servidor debe ser accesible desde esa red y el cortafuegos debe permitir la conexión al puerto utilizado.

Para publicar, basta con subir la carpeta completa a un alojamiento estático que sirva correctamente HTML, CSS, JSON y módulos `.mjs`. No hay instalación de paquetes ni proceso de compilación.

## Estructura

```text
tapsongs\
  index.html
  minimal.html
  admin.html
  notes.html
  test.html
  songs.json
  readme.md
  css\
    styles.css
  js\
    core.mjs
    shared.mjs
    player.mjs
    admin.mjs
    notes.mjs
    test.mjs
    core.test.mjs
    audio.test.mjs
    player.test.mjs
```

| Archivo | Responsabilidad |
| --- | --- |
| [songs.json](songs.json) | Repertorio original distribuido con la web. |
| [css/styles.css](css/styles.css) | Apariencia compartida, diseño adaptable y estados de pulsación. |
| [js/core.mjs](js/core.mjs) | Notación musical, frecuencias, validación, secuencias, carrusel y modelo de sesión. |
| [js/shared.mjs](js/shared.mjs) | Motor de audio, eventos de pulsación, almacenamiento, carga del catálogo, volumen y errores. |
| [js/player.mjs](js/player.mjs) | Controlador compartido de Cantar y Modo móvil: avance, seguimiento, carga de canción y recuperación del progreso. |
| [js/admin.mjs](js/admin.mjs) | Editor visual, validación, importación, exportación y restauración. |
| [js/notes.mjs](js/notes.mjs) | Generación de los botones de prueba y lectura de frecuencias. |
| [js/test.mjs](js/test.mjs) | Comparador de sonidos con nota y volumen independientes. |

## Formato de canciones

Ejemplo de estructura; las notas siguientes son ilustrativas, no la melodía completa:

```json
{
  "version": 1,
  "songs": [
    {
      "id": "mi-cancion",
      "title": "Mi canción",
      "sections": [
        {
          "id": "estribillo",
          "title": "Estribillo",
          "notes": ["DO4", "RE4", "MI4", "DO5"]
        },
        {
          "id": "estrofa-1",
          "title": "Estrofa 1",
          "notes": ["SOL4", "LA4", "SI4", "DO5"]
        }
      ]
    }
  ]
}
```

Reglas:

- `version` debe ser `1`; `songs` debe ser una lista.
- El `id` de cada canción debe ser único dentro del catálogo.
- El `id` de cada sección debe ser único dentro de su canción.
- Los identificadores y títulos no pueden estar vacíos.
- Cada canción debe tener al menos una sección, y cada sección al menos una nota.
- Se admite un catálogo vacío (`"songs": []`); en ese caso se puede utilizar la escala.
- El orden de canciones, secciones y notas se conserva.
- No hay duraciones, silencios ni reproducción automática: el usuario marca el ritmo.

El repertorio publicado incluye:

- **La Marimorena:** 24 notas de estribillo y 32 de estrofa, 56 en total.
- **Campanas de Belén:** Estrofa 1 (36 notas), Estribillo (21), Estrofa 2 (38) y Estribillo repetido (21), 116 en total. Se conservan los SI naturales y los SI bemoles de la secuencia aportada.
- **Noche de Paz:** una estrofa de 46 notas, con las siete frases musicales aportadas, sin letras ni enlaces.
- **Blanca Navidad:** una melodía de 67 notas, con las octavas y los sostenidos aportados.
- **El tamborilero:** una melodía de 51 notas, con el SI bemol aportado.
- **Feliz Navidad:** una melodía de 64 notas, con las octavas y el FA sostenido aportados.
- **Los peces en el río:** una melodía de 98 notas, incluidas las repeticiones y los SOL sostenidos aportados.

### Notación musical

Cada nota contiene nombre, alteración opcional y octava:

| Ejemplo | Significado |
| --- | --- |
| `DO4` | Do central, aproximadamente 261,63 Hz. |
| `DO5` | Do una octava por encima de DO4; corresponde al DO↑ del ejemplo original. |
| `RE5` | Re de esa octava superior. |
| `LA4` | Referencia de afinación de 440 Hz. |
| `DO#4` | Do sostenido. |
| `REb4` | Re bemol, equivalente en frecuencia a DO#4. |

Se admiten `DO`, `RE`, `MI`, `FA`, `SOL`, `LA` y `SI`, con `#` o `b` opcionales y octavas 2 a 6. El rango sonoro es de DO2 a SI6: alteraciones que lo sobrepasen, como DOb2 o SI#6, se rechazan. No se utiliza el símbolo ↑ en el JSON.

## Solución técnica

### Audio sintetizado

El motor compartido utiliza un `AudioContext`, uno o varios `OscillatorNode` y nodos de ganancia. Las formas simples utilizan un oscilador; el sonido mixto y la campana combinan tres componentes. La campana se atenúa mientras se mantiene pulsada, a diferencia de los sonidos sostenidos.

```text
OscillatorNode(s) → ganancia de cada componente → ganancia general → salida
```

La nota se convierte en un número MIDI y su frecuencia se calcula con temperamento igual:

```text
frecuencia = 440 × 2 ^ ((midi - 69) / 12)
```

El contexto se crea/activa al pulsar, para cumplir las restricciones del navegador sobre reproducción iniciada por el usuario. Cada nota utiliza osciladores nuevos, por lo que las notas iguales consecutivas también se reatacan.

La entrada de volumen tiene una rampa de 20 ms. Al soltar se reduce suavemente la ganancia y se detiene el oscilador a los 40 ms, evitando cortes bruscos. Un contador de generación cancela los arranques pendientes si el usuario suelta antes de que se active el contexto de audio.

El volumen inicial es **65 %** y la ganancia máxima del motor es **0,8**. Un volumen ya guardado se respeta. La salida final depende también del volumen multimedia y del altavoz del dispositivo; este control no puede modificar el volumen del sistema.

### Pulsación sostenida

Se utilizan Pointer Events para ratón y pantalla táctil, con captura del puntero para recibir la liberación aunque ocurra fuera del botón. También se gestionan espacio e Intro, ignorando la repetición automática del teclado.

La nota se detiene al soltar, cancelar el puntero, perder la captura o el foco, ocultar la página o abandonarla. En la página de pruebas, comenzar otra nota libera la anterior.

### Persistencia y carga

Se utilizan dos claves de `localStorage`:

| Clave | Contenido |
| --- | --- |
| `tapsongs.catalog.v1` | Catálogo completo guardado desde el administrador. |
| `tapsongs.session.v1` | `songId`, índice `next` de la próxima nota y `volume`. |
| `tapsongs.tune.v1` | Sonido elegido en Cantar; si no existe se utiliza `cuadrada`. |

La carga da prioridad al catálogo local. Si no existe, obtiene el repertorio de [songs.json](songs.json) mediante `fetch`. La URL se resuelve respecto al módulo con `import.meta.url`, por lo que funciona también al publicar la web en una subcarpeta.

El índice guardado corresponde a la **próxima** nota, no a una nota que deba seguir sonando al volver. Cantar recupera ese índice; Modo móvil lo reinicia al entrar o recargar. La recarga nunca inicia audio automáticamente. Si la canción guardada ya no existe se utiliza la escala; si su posición queda fuera de la secuencia se reinicia.

Los datos se comparten entre páginas del mismo origen, pero no entre dispositivos. Cambiar protocolo, dominio o puerto cambia el almacenamiento disponible. Borrar los datos del navegador puede eliminar el repertorio local y el progreso.

Mediante el evento `storage`, Cantar y Modo móvil detectan cambios de catálogo realizados en otra pestaña y actualizan el repertorio; también recogen cambios de volumen y sonido. El evento `pageshow` recupera la sesión si el navegador restaura una página desde la caché de navegación, reiniciando la posición si se trata de Modo móvil. El administrador avisa si otra pestaña cambia el catálogo para evitar sobrescribirlo inadvertidamente. No hay sincronización del progreso en tiempo real entre pestañas.

### Validación y errores

Los catálogos importados y los borradores se validan antes de guardar o exportar. Las notas se normalizan y se rechazan identificadores duplicados, títulos vacíos, secciones vacías y notas no válidas.

Los errores se muestran en la página y se registran en la consola. Un catálogo inválido impide cargar el repertorio en Cantar hasta importarlo o restaurarlo desde Admin. Si la sesión guardada es inválida, se muestra el error y se utiliza una sesión inicial.

## Compartir cambios en el repertorio

1. Editar las canciones desde Admin.
2. Pulsar Guardar para probarlas localmente en Cantar.
3. Exportar el JSON.
4. Sustituir el [songs.json](songs.json) publicado por el archivo exportado.

Los navegadores con una copia local guardada seguirán utilizando esa copia. Para leer de nuevo el archivo publicado deben pulsar «Restaurar canciones originales» en Admin. Conviene exportar antes cualquier cambio local que se quiera conservar.

## Tests

Se utiliza el runner integrado de Node.js, sin dependencias adicionales. Desde la carpeta del proyecto:

```powershell
Set-Location "D:\GIT\alex\miniwebs\tapsongs"
node --test js\core.test.mjs js\audio.test.mjs js\player.test.mjs
```

Los tests de [js/core.test.mjs](js/core.test.mjs) comprueban afinación, octavas, alteraciones, las secuencias originales de Marimorena, Campanas de Belén y Noche de Paz, el reinicio, el carrusel y la validación de catálogo/sesión.

Los de [js/audio.test.mjs](js/audio.test.mjs) utilizan dobles del contexto de audio para comprobar cancelación de arranques pendientes, reataque, parada, niveles de ganancia y eventos de pulsación. No sustituyen una prueba de escucha en el móvil.

Los de [js/player.test.mjs](js/player.test.mjs) verifican los parámetros de URL, la persistencia de la selección y los errores antes de redirigir.

## Límites actuales

- No se graba ni analiza la voz y no se solicita acceso al micrófono.
- No hay acompañamiento, metrónomo, transposición ni instrumentos muestreados.
- No hay servidor de guardado, cuentas de usuario ni sincronización entre dispositivos.
- No hay modo offline garantizado ni service worker.
- Para conservar y compartir el repertorio, deben exportarse copias del JSON.
