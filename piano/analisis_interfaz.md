# Análisis: diseño de pantallas

Fecha: 26/12/2026. Vale tanto [con cable MIDI](analisis_cableMidi.md) como [sin él](analisis_noMidi.md).

## Criterios

- **Tablet en horizontal, en el atril:** todo se tiene que leer a unos 60 cm.
- **Manos en el piano:** mientras toca, la web avanza sola y no obliga a tocar la pantalla.
- **Poco texto:** iconos grandes y frases cortas.
- **Una cosa cada vez:** una acción principal por pantalla.
- **Sin castigos:** un fallo no resta ni pone nada en rojo; solo se vuelve a intentar.
- **Color con apoyo:** cada nota tiene un color fijo, pero siempre acompañado de su nombre.

## Mapa

```text
Inicio
├── Canciones → Tocar canción → Premio
├── Juegos    → Jugar         → Premio
├── Mis estrellas
└── Zona de padres (pulsación larga)
```

## 1. Inicio

```text
┌────────────────────────────────────────────────────┐
│  ¡Hola!                                   ★ 24  ⚙  │
│                                                    │
│   ┌──────────────┐  ┌──────────────┐  ┌─────────┐  │
│   │      ♪       │  │      🎯      │  │    ★    │  │
│   │  Canciones   │  │    Juegos    │  │  Mis    │  │
│   │              │  │              │  │estrellas│  │
│   └──────────────┘  └──────────────┘  └─────────┘  │
│                                                    │
│          ▶  Seguir con «Estrellita»                │
└────────────────────────────────────────────────────┘
```

## 2. Canciones

Tarjetas grandes con dibujo, título, dificultad (1 a 3) y estrellas conseguidas. Primero *Cumpleaños feliz* y *Estrellita*. Todas disponibles, sin candados.

## 3. Tocar canción

Es la pantalla principal.

```text
┌────────────────────────────────────────────────────┐
│ ←   Estrellita            ●●●○○○○            🎤 ✓  │
│                                                    │
│        DO    DO   [SOL]   SOL    LA    LA    SOL   │
│                     ▲                              │
│                  dedo 4                            │
│                                                    │
│   ┌──┬─┬──┬─┬──┬──┬─┬──┬─┬──┬─┬──┬──┐              │
│   │  │█│  │█│  │  │█│  │█│  │█│  │  │              │
│   │  └┬┘  └┬┘  │  └┬┘  └┬┘  └┬┘  │  │              │
│   │DO │RE  │MI │FA │▓SOL│LA  │SI │DO│              │
│   └───┴────┴───┴───┴────┴────┴───┴──┘              │
│  [ ↺ Otra vez ]                 [ Lo he tocado ▶ ]│
└────────────────────────────────────────────────────┘
```

- Arriba, la tira de notas; la actual, más grande.
- Abajo, el teclado con la tecla iluminada. Muestra solo el tramo que usa la canción.
- Acierto: la nota se pone verde y avanza. Fallo: se marca suavemente la tecla que ha sonado.
- «Lo he tocado» sirve de reserva cuando el micrófono falla. Con cable MIDI se puede ocultar.

### Niveles de ayuda

| Nivel | Qué se ve |
|---|---|
| 1 | Teclado iluminado, nombres, colores y dedos |
| 2 | Pentagrama con nombres y teclado sin iluminar |
| 3 | Solo pentagrama |

## 4. Juegos

| Juego | Pantalla | Objetivo |
|---|---|---|
| Caza la nota | Un nombre o una nota en el pentagrama, y ella la toca | Teclado y lectura |
| Eco | Un altavoz; escucha y repite de 2 a 5 notas | Oído |
| Ritmo | Un botón enorme para dar golpes al compás | Ritmo |

Partidas de 5 intentos, para que sean cortas.

## 5. Premio y estrellas

Al terminar: estrellas, una animación breve, un mensaje tuyo y dos botones, «Otra vez» y «Seguir». La estrella principal es por terminar; las extra, por tocar con menos ayudas. «Mis estrellas» muestra lo conseguido, sin comparaciones ni rachas que se pierdan.

## 6. Zona de padres

Se abre con una pulsación larga en ⚙:

- Elegir la entrada: micrófono, MIDI o solo pantalla.
- Probar la entrada y ver la nota detectada.
- Escribir los mensajes de premio.
- Añadir canciones.
- Ver qué notas le cuestan más.

## Detalles técnicos

- Botones de al menos 64 px y notas de la tira de 48 px o más.
- Indicador visible de que el micrófono o el cable funciona, con un aviso claro si no.
- La pantalla no se apaga mientras practica (Screen Wake Lock API).
- Instalable en la pantalla de inicio y a pantalla completa (PWA).
- El sonido de premio no suena mientras el micrófono escucha.

## Primera versión

Solo tres pantallas: **Canciones**, **Tocar canción** (nivel 1) y **Premio**. Con eso ya se puede ver si le gusta antes de hacer el resto.
