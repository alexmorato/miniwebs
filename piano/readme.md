# Estrellita con micrófono

Prototipo independiente para tocar *Estrellita* nota a nota: la web espera a la nota indicada y permite avanzar manualmente si no la reconoce. También muestra la nota detectada, la frecuencia, la desviación respecto a la afinación y el nivel de entrada. No graba ni envía el audio. No necesita dependencias ni compilación.

## Usar en la tablet

Publica la carpeta `piano` en un alojamiento estático con **HTTPS** y abre `index.html` en Chrome para Android. Pulsa **Encender micrófono** y acepta el permiso. Para detenerlo, pulsa **Apagar micrófono**; también se detiene al salir de la página o pasar a otra aplicación.

Pulsa **Empezar canción** y toca la nota que se muestra, con el DO central como DO4. Las notas aparecen sobre sus teclas: la que está abajo es la actual y las de arriba son las siguientes. Al acertar, bajan una posición y vuelven a esperar; no hay una velocidad impuesta. Las notas repetidas se muestran como bloques separados. La tecla azul indica la nota esperada y la verde la nota detectada. La canción avanza al reconocer la nota correcta, sin evaluar el ritmo ni penalizar errores. **Lo he tocado** permite continuar manualmente, también sin micrófono; **Volver al principio** reinicia la canción.

El micrófono solo funciona en un contexto seguro: HTTPS o `localhost`. Abrir la dirección HTTP de la IP del ordenador desde la tablet **no** permite usarlo. Un archivo abierto directamente tampoco es una forma fiable de probarlo.

Para probar en el propio ordenador:

```powershell
python -m http.server 8000 --directory "D:\GIT\alex\miniwebs\piano"
```

Abre `http://localhost:8000` en el ordenador.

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
node --test tono.test.mjs cancion.test.mjs
```

Los tests usan señales sintéticas. La prueba real con el teclado y la tablet es necesaria para valorar la fiabilidad y la respuesta a notas repetidas.
