# Canciones de piano con micrófono

Prototipo independiente para tocar canciones nota a nota: la web espera a la nota indicada y permite avanzar manualmente si no la reconoce. Incluye *Estrellita*, *Cumpleaños feliz*, *Noche de paz*, *Jingle bells*, *We wish you a merry Christmas*, *Deck the halls*, *Rudolf el reno*, *La marimorena*, *Los peces en el río*, *Mi burrito sabanero* y el ejercicio **Probar todas las teclas**; *Cumpleaños feliz*, *Noche de paz* y *Los peces en el río* usan las secuencias existentes de [TapSongs](../tapsongs/songs.json). También muestra la nota detectada, la frecuencia, la desviación respecto a la afinación y el nivel de entrada. No graba ni envía el audio. No necesita dependencias ni compilación.

## Usar en la tablet

Publica la carpeta `piano` en un alojamiento estático con **HTTPS** y abre `index.html` en Chrome para Android. Pulsa **Encender micrófono** y acepta el permiso. Para detenerlo, pulsa **Apagar micrófono**; también se detiene al salir de la página o pasar a otra aplicación.

Usa el botón ⛶ de arriba a la derecha para entrar o salir de pantalla completa, si el navegador lo permite.

Elige una canción, pulsa **Empezar canción** y toca la nota que se muestra, con el DO central como DO4. Las notas aparecen sobre sus teclas: la que está abajo es la actual y las de arriba son las siguientes. Al acertar, bajan una posición y vuelven a esperar; no hay una velocidad impuesta. Las notas repetidas se muestran como bloques separados. La tecla azul indica la nota esperada y la verde la nota detectada. La canción avanza al reconocer la nota correcta, sin evaluar el ritmo ni penalizar errores. **Lo he tocado** permite continuar manualmente, también sin micrófono; **Volver al principio** reinicia la canción y **Canciones** regresa al selector y apaga el micrófono.

**Probar todas las teclas** recorre de forma descendente las 25 teclas mostradas, desde DO6 hasta DO4, incluidas las negras. Las teclas negras se nombran con sostenidos: por ejemplo, DO#4 es la misma tecla que REb4.

Activa **Mostrar pentagrama** para ver notas en clave de sol, con sus nombres y sostenidos. Puedes elegir cómo avanza:

- **Solape de 3 notas:** muestra hasta 16 notas; las tres últimas aparecen sombreadas cuando hay un bloque posterior. Al llegar a ellas se carga el siguiente bloque, que empieza con esas mismas tres notas. No se repiten ni se saltan al tocar.
- **Desplazamiento suave:** las notas se desplazan hacia la izquierda después de cada acierto y la siguiente queda resaltada. No avanzan por tiempo: la canción sigue esperando.

El pentagrama muestra las alturas, no la duración ni el ritmo; los bloques no son compases. Puedes desmarcar **Mostrar notas que bajan** para ocultar esa ayuda; el teclado sigue visible. Las opciones se mantienen al cambiar de canción durante la sesión y vuelven a su estado inicial al recargar.

## Añadir canciones

En el selector, abre **Añadir una canción**, escribe un título y las notas, y pulsa **Guardar canción**. Se pueden separar por espacios, comas, punto y coma o saltos de línea. Por ejemplo:

```text
DO4 DO4 SOL4 SOL4 LA4 LA4 SOL4
```

Admite sostenidos y bemoles como `FA#4` o `SIb4`, entre DO4 y DO6, con un máximo de 400 notas. Los bemoles se muestran mediante su sostenido equivalente. Las canciones añadidas pueden eliminarse desde el selector; las originales no se modifican.

Se guardan en el almacenamiento local de ese navegador y origen: no se sincronizan con otros dispositivos y pueden perderse al borrar los datos del navegador. La web no modifica los archivos publicados. Si el almacenamiento falla o contiene datos inválidos, se muestra un aviso y no se sobrescribe el repertorio guardado.

## Repertorio en JSON

Las canciones originales y el ejercicio están en [canciones.json](canciones.json), que la web carga al abrirse. Cada canción tiene un título y una lista ordenada de notas:

```json
{
  "version": 1,
  "songs": [
    { "title": "Mi canción", "notes": ["DO4", "RE4", "MI4"] }
  ]
}
```

Para incluir una canción en la web publicada, añádela al archivo y publica de nuevo la carpeta. Se admiten las mismas notas y límites que en el editor. Si el archivo no se carga o no es válido, se muestra un error; las canciones personales siguen estando disponibles.

El botón **Exportar repertorio (JSON)** descarga un único archivo con las canciones publicadas y las añadidas en ese navegador. No modifica automáticamente el JSON publicado ni sincroniza dispositivos. Para conservar una copia de las canciones de la tablet, expórtala desde la propia tablet.

El micrófono solo funciona en un contexto seguro: HTTPS o `localhost`. Abrir la dirección HTTP de la IP del ordenador desde la tablet **no** permite usarlo. Un archivo abierto directamente tampoco es una forma fiable de probarlo.

Para probar en el propio ordenador:

```powershell
python -m http.server 8000 --directory "D:\GIT\alex\miniwebs\piano"
```

Abre `http://localhost:8000` en el ordenador.
No abras la página con `file://`: la carga de módulos y del repertorio JSON necesita un servidor.

## Prueba propuesta

Coloca la tablet cerca del teclado, con el piano sonando por sus altavoces. Toca una nota cada vez, sin pedal:

1. Toca la escala de DO despacio y comprueba cada nota.
2. Prueba notas repetidas, despacio y rápido, y toca *Estrellita*.
3. Repite con el ruido normal de casa.

Si el medidor se mueve pero no aparece una nota, prueba a bajar el umbral. Si aparecen notas sin tocar, súbelo. Los resultados dependen del instrumento, la habitación y el micrófono; algunos navegadores pueden seguir aplicando procesamiento de audio.

La prueba estima la nota predominante, no detecta acordes. Para notas repetidas intenta distinguir un nuevo ataque por una pausa o una subida de volumen tras el decaimiento; esto es aproximado y puede fallar o detectar ataques de más. Suelta y vuelve a tocar, o utiliza el botón manual. El teclado dibujado muestra DO4–DO6; se pueden detectar notas fuera de ese tramo. El rango aproximado del detector es 80–1200 Hz (aproximadamente MI2–RE6), pero la fiabilidad varía.

## Tests

```powershell
Set-Location "D:\GIT\alex\miniwebs\piano"
node --test tono.test.mjs cancion.test.mjs pentagrama.test.mjs
```

Los tests usan señales sintéticas. La prueba real con el teclado y la tablet es necesaria para valorar la fiabilidad y la respuesta a notas repetidas.
