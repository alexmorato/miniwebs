# Análisis: web de piano sin cable MIDI

Fecha: 26/12/2026. Alternativa con cable: [analisis_cableMidi.md](analisis_cableMidi.md), que describe también la alumna, los objetivos y el plan pedagógico.

## Recomendación

**Micrófono de la tablet**, con un botón manual de reserva y juegos en pantalla. No cuesta nada y encaja con lo que toca ahora: melodías fáciles, nota a nota.

Antes de construir toda la web hay que probar el micrófono con su teclado, en su habitación. Si falla mucho, se pasa al cable MIDI sin rehacer las canciones ni los juegos.

## Opciones

| Opción | Cómo funciona | A favor | En contra |
|---|---|---|---|
| **A. Micrófono** | La web escucha y reconoce la nota | Gratis, sin cables, vale cualquier piano | Sensible al ruido, mal con acordes |
| **B. Sin detección** | La tablet guía y ella o un adulto pulsa "siguiente" | Muy simple y nunca falla | No sabe si acierta |
| **C. Solo pantalla** | Juegos en un teclado táctil, sin el piano | Sirve para practicar fuera de casa | No practica en teclas reales |
| **D. MIDI Bluetooth** | Adaptador inalámbrico en los puertos DIN | Preciso y sin cables a la tablet | Hay que comprar el adaptador y validar la compatibilidad |

La opción D sigue siendo MIDI. Hay adaptadores como CME WIDI Master o Yamaha MD-BT01, pero en Chrome para Android probablemente habría que conectarlos con Web Bluetooth. No conviene comprarlo sin probar antes esa vía.

## Qué se consigue con cada objetivo

| Objetivo | Con micrófono | Sin detección |
|---|---|---|
| Canciones | "Te espero" para melodías de una nota | Guía paso a paso o a velocidad fija |
| Notas del teclado | "Toca un FA" y comprueba | Señalarlo en el teclado de la pantalla |
| Lectura | Lee del pentagrama y lo toca | Lee y responde en pantalla |
| Ritmo | Aproximado, por detección de ataques | Dando golpes en la pantalla, no en el piano |
| Oído | La tablet toca, calla y escucha | La tablet toca y responde en pantalla |

## Cómo funcionaría el micrófono

- `getUserMedia` y Web Audio capturan el sonido; un algoritmo de detección de tono (McLeod o YIN, por ejemplo con la librería `pitchy`) calcula la frecuencia.
- Se desactivan `echoCancellation`, `noiseSuppression` y `autoGainControl`, pensados para la voz, que distorsionan el piano.
- Una nota se da por buena cuando coincide con la esperada y se mantiene estable un instante.
- El audio se analiza en la tablet: no se graba ni se envía.
- Requiere HTTPS y permiso del usuario.

## Limitaciones del micrófono

| Problema | Cómo se mitiga |
|---|---|
| Confunde la octava, por los armónicos del piano | Comparar con la nota esperada y ser tolerante en las canciones |
| Notas repetidas (dos DO seguidos) | Exigir un nuevo ataque, no solo el mismo tono |
| Acordes y dos manos | Limitarse a melodías de una nota |
| Notas graves menos fiables | Usar la zona central del teclado |
| Televisión, voces o pedal de resonancia | Habitación tranquila y sin pedal |
| La tablet se oye a sí misma | No escuchar mientras la tablet emite sonido |
| **Con auriculares no oye nada** | El teclado tiene que sonar por los altavoces |

Si no reconoce una nota, ella nunca debe quedarse atascada: un botón "lo he tocado" permite seguir.

## Prueba previa

Una página mínima que muestre la nota detectada, y comprobar en su sitio habitual:

1. La escala de DO, subiendo y bajando.
2. Notas repetidas, despacio y rápido.
3. *Estrellita* completa.
4. Lo mismo con el ruido normal de casa.

Si la escala y *Estrellita* se reconocen casi siempre a la primera, el micrófono es suficiente para las fases 1 y 2.

## Comparación con el cable MIDI

| | Micrófono | Cable MIDI |
|---|---|---|
| Coste | Ninguno | Interfaz y adaptador |
| Preparación | Abrir y permitir el micrófono | Conectar el cable |
| Fiabilidad | Buena en notas sueltas y silencio | Muy alta |
| Acordes y dos manos | No fiable | Sí |
| Ritmo | Aproximado | Preciso |
| Auriculares | No | Sí |

## Plan propuesto

1. Prueba del micrófono.
2. Canciones con "te espero" y botón manual.
3. Pentagrama y juego "caza la nota".
4. Oído y ritmo, este último en la pantalla.

Conviene separar en el código la entrada (micrófono, toque o MIDI) del resto de la web. Así se puede añadir el cable más adelante, cuando pase a tocar con las dos manos.
