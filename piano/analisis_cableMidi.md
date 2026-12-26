# Análisis: web de piano con cable MIDI

Fecha: 26/12/2026. Alternativa sin cable: [analisis_noMidi.md](analisis_noMidi.md).

## Punto de partida

- **Alumna:** 8 años. Conoce la escala básica y toca *Cumpleaños feliz*, *Estrellita, ¿dónde estás?* y otras cosas muy fáciles.
- **Teclado:** grande, con MIDI redondo de 5 pines (DIN).
- **Tablet:** Android.
- **Objetivos:** tocar canciones que le gusten, conocer las notas del teclado, leer partituras, ritmo y oído.

## Recomendación

Una web a medida, con la tablet en el atril y conectada al teclado por MIDI. La web sabe exactamente qué tecla pulsa, cuándo y con qué fuerza.

No pretende competir con un curso completo, sino ser un complemento para practicar 10-15 minutos con sus canciones.

## Qué hay que comprar

- Un interfaz USB-MIDI con conector de 5 pines, por ejemplo Roland UM-ONE mk2 o M-Audio Uno. Conviene evitar los cables genéricos muy baratos, porque algunos pierden notas.
- Un adaptador OTG de USB-A a la entrada de la tablet (normalmente USB-C).

```text
Teclado (MIDI OUT) → cable USB-MIDI → adaptador OTG → tablet (Chrome)
```

El sonido sigue saliendo del teclado y la tablet solo escucha. Se pueden usar auriculares en el teclado.

Si no reacciona:

- Probar a enchufar el otro conector DIN, porque el etiquetado IN/OUT de estos cables confunde.
- En el UM-ONE mk2, poner el selector trasero en `TAB`.
- Comprobar que la tablet admite USB OTG.

## Qué haría la web

- **Teclado dibujado** que ilumina la tecla siguiente, con el nombre de la nota y el número de dedo.
- **Modo "te espero":** no avanza hasta que acierta, sin prisas ni penalizaciones.
- **Pentagrama**, quitando ayudas poco a poco.
- **Juegos cortos:** caza la nota, eco de oído y ritmo.
- **Premios:** estrellas, colores y mensajes personalizados.

## Plan por fases

| Fase | Qué incluye | Objetivos |
|---|---|---|
| 1 | Prueba de conexión MIDI y canciones con modo "te espero" | Canciones, notas |
| 2 | La misma canción en pentagrama y juego "caza la nota" | Lectura |
| 3 | Metrónomo y puntuación de ritmo | Ritmo |
| 4 | Juego de eco: la tablet toca y ella repite | Oído |

**Primeras canciones:** *Cumpleaños feliz* y *Estrellita*. Como ya se las sabe, puede centrarse en leerlas y usar los dedos correctos. Después, una nueva que elija ella.

**Sesión tipo:** un juego corto de calentamiento, una canción y un premio.

**Técnica:** la web puede indicar qué dedo usar, pero no comprobarlo. Hay que vigilar la digitación y la postura, o complementarlo con un profesor.

## Solución técnica

- HTML, CSS y JavaScript estáticos, sin servidor de aplicación, como [tapsongs](../tapsongs/readme.md).
- Web MIDI API (`navigator.requestMIDIAccess()`). Chrome pide permiso al usuario.
- Publicación con HTTPS (por ejemplo, GitHub Pages). Abrir `http://IP-DEL-PC` no sirve para usar MIDI.
- VexFlow para dibujar el pentagrama.
- Web Audio para el metrónomo y el juego de oído.
- Progreso guardado en `localStorage`.

Detalles a tener en cuenta:

- Muchos teclados envían "soltar tecla" como `Note On` con velocidad 0.
- Hay que ignorar los mensajes de reloj y *active sensing*.
- La nota MIDI 60 es el `DO4` de la notación de tapsongs.

### Canciones

Se puede partir del formato de [songs.json](../tapsongs/songs.json), que ya usa DO, RE, MI. Habría que añadir duraciones y digitación. Su repertorio actual es navideño, así que *Cumpleaños feliz* y *Estrellita* hay que añadirlas, y conviene revisar qué canciones son adecuadas para sus manos.

## Alternativas ya hechas

| Alternativa | A favor | En contra |
|---|---|---|
| Simply Piano, Flowkey, Skoove, Yousician | Cursos completos y pulidos | Normalmente de pago y poco personalizables |
| Synthesia | Notas que caen y permite cargar MIDI propios | Enseña poco a leer |
| Sightread (web gratuita) | Útil para probar la idea y el cable sin programar | Poco adaptada a una niña |
| Método en papel (Piano Adventures, Bastien) o profesor | Lo mejor para técnica y postura | Sin la parte interactiva de una app |

## Sobre el iPad

Safari no soporta Web MIDI, y los demás navegadores de iPad tampoco. Si algún día se cambia de tablet, habrá que tenerlo en cuenta.

## Primeros pasos

1. Desarrollar la fase 1 usando el teclado en pantalla como entrada.
2. Comprar el interfaz y el adaptador.
3. Comprobar el cable con una pantalla de prueba MIDI.
