# Prueba de micrófono para piano

Prototipo independiente que escucha el piano y muestra la nota, la frecuencia, la desviación respecto a la afinación y el nivel de entrada. No graba ni envía el audio. No necesita dependencias ni compilación.

## Usar en la tablet

Publica la carpeta `piano` en un alojamiento estático con **HTTPS** y abre `index.html` en Chrome para Android. Pulsa **Encender micrófono** y acepta el permiso. Para detenerlo, pulsa **Apagar micrófono**; también se detiene al salir de la página o pasar a otra aplicación.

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

Esta prueba estima la nota predominante, no detecta acordes ni cuenta pulsaciones. En notas repetidas puede mantener la misma nota en pantalla sin distinguir ataques. El teclado dibujado muestra DO4–DO6; se pueden detectar notas fuera de ese tramo. El rango aproximado del detector es 80–1200 Hz (aproximadamente MI2–RE6), pero la fiabilidad varía.

## Tests

```powershell
Set-Location "D:\GIT\alex\miniwebs\piano"
node --test tono.test.mjs
```

Los tests usan señales sintéticas. La prueba real con el teclado y la tablet es necesaria para valorar la fiabilidad y la respuesta a notas repetidas.
