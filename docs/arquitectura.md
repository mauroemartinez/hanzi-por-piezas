# Mapa del código

Cómo está armada la app y dónde tocar para cada tipo de cambio. Si venís a
aportar, leé primero [CONTRIBUTING](../CONTRIBUTING.md) y las reglas de diseño del
[ROADMAP](../ROADMAP.md).

![Cómo funciona Hanzi por piezas](como-funciona.svg)

Las tecnologías y el porqué de cada una están en el
[README](../README.md#tecnologías-y-por-qué).

- [Panorama](#panorama)
- [Cómo arranca](#cómo-arranca)
- [`app/app.js` por secciones](#appappjs-por-secciones)
- [Los datos](#los-datos)
- [Qué se guarda y qué se calcula](#qué-se-guarda-y-qué-se-calcula)
- [Vistas y rutas](#vistas-y-rutas)
- [Varias pestañas, cuenta y ranking](#varias-pestañas-cuenta-y-ranking)
- [Sin conexión](#sin-conexión)
- [Estilos](#estilos)
- [Pruebas](#pruebas)
- [Publicación](#publicación)
- [Recetas](#recetas)

## Panorama

No hay framework ni paso de compilación: la carpeta `app/` **es** la página.

| Carpeta | Qué tiene |
|---|---|
| `app/` | La página publicada: `index.html`, `styles.css`, `app.js` y los datos |
| `build/` | Lo que se cura a mano (`*.json`) y los programas que generan los datos de `app/` |
| `tests/` | Control del currículo (`data.mjs`) y pruebas en navegador (`e2e.mjs`, `browser.mjs`) |
| `docs/` | Esta guía y la de traducción |
| `supabase/` | El SQL de las cuentas, el progreso en la nube y el ranking, con el paso a paso |
| `.github/` | Plantillas de issue y pull request, pruebas automáticas y publicación |
| `LICENSES/` | Las licencias de los datos y bibliotecas de terceros |

Archivos de `app/`:

| Archivo | Qué es | ¿Se edita a mano? |
|---|---|---|
| `index.html` | El esqueleto: cabecera, portada y el diálogo de detalle | Sí |
| `styles.css` | Todos los estilos | Sí |
| `app.js` | Toda la lógica, en un solo archivo | Sí |
| `community.js`, `community-config.js` | Cuenta (Google o código por mail), progreso en la nube y ranking, contra Supabase | Sí |
| `grammar.js`, `pinyin.js` | Contenido de Gramática y catálogo de sílabas grabadas | Sí |
| `voces.js` | Qué palabras tienen grabación de una persona (voz «Grabada») | No: lo genera `node build/audio_words.mjs` |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | Uso sin conexión e instalación como app | Sí |
| `vendor/hanzi-writer.min.js` | Hanzi Writer, para animar y practicar trazos | No (es de terceros) |
| `data.js`, `es.js`, `strokes/`, `strokes-traditional/` | El currículo, las traducciones y los trazos | No: los genera `build/build_data.py` |
| `frases.js` | Frases y oraciones de ejemplo | No: lo genera `node build/check_frases.mjs --write` |

## Cómo arranca

1. `index.html` muestra la portada y carga los scripts chicos (`pinyin.js`,
   `grammar.js`, `frases.js`, `community*.js`) y `app.js`.
2. `boot()` (al final de `app.js`) pide `data.js` y `es.js` en paralelo, arma la
   lista (`decode`), lee el progreso guardado (`loadLocal`) y dibuja la vista que
   indica la dirección (`route` → `render`).
3. Hanzi Writer y los archivos de trazos se piden después, sin frenar el arranque.

Toda la interfaz se construye con `h(etiqueta, atributos, ...hijos)`, que crea
elementos del DOM. No se usa `innerHTML` con datos: lo que escribe una persona o
viene de una copia importada entra siempre como texto.

## `app/app.js` por secciones

El archivo es una sola función que se ejecuta al cargar. Cada sección empieza con
un comentario `// ============ nombre ============`; buscá ese texto para saltar.

| Sección | Qué hay |
|---|---|
| utilidades | `h`, `svgEl`, `icon`, `fmt`, `plural`, `shuffle` |
| carga de datos | `decode`, `senses` y `shortGloss` (significados), `leafList` (piezas), búsqueda |
| trazos | Carga de los archivos de trazos, `glyphSvg`, la pizarra de práctica |
| audio | Voz del navegador (`speak`), elección de voz, sílabas grabadas |
| progreso (local) | `cards` y `meta`, validación (`validRec`, `cleanMeta`), guardado y combinación (`mergeCards`, `mergeMeta`) |
| repaso espaciado | FSRS-4.5: `schedule(ficha, nota, ahora)` |
| sincronización con la cuenta | Solo en la versión Artifact: `pull`, `flush` |
| estado de la sesión | `stats()`, qué toca aprender (`nextNew`) y repasar (`dueItems`) |
| piezas de interfaz | La tarjeta de una ficha (`itemPanel`) y sus partes |
| juego | Medallas, niveles, `gameState()`, `celebrate()` |
| compañeros | `PETS`, sus dibujos (`PET_ART`), `mascotEl`, la tarjeta de Perfil |
| vistas | Hoy, Frases, Aprender, Repasar, minijuegos, Lista, Ajustes, Reglas, detalle |
| ruteo y arranque | `render`, `route`, atajos de teclado, `boot` |

## Los datos

**Un ítem de la lista** (`ITEMS`, armado por `decode` a partir de `data.js`):

| Campo | Qué es |
|---|---|
| `h` | Los caracteres (forma simplificada). Es la clave de todo |
| `kind` | 0 pieza, 1 carácter, 2 palabra, 3 carácter que también es palabra |
| `level`, `band` | Nivel HSK y etapa en la que entra |
| `py` | Pinyin principal |
| `en` | Acepciones en inglés. Las de español salen de `es.js` con `senses(it)` |
| `deps` | Posiciones de los ítems que hay que saber antes (sus piezas o caracteres) |
| `x` | Extras: `d` descomposición, `e` etimología, `t` forma tradicional, `r` y `f` otras lecturas |

`BY_H` es el mapa de `h` a ítem. `leafList(it)` devuelve las piezas con las que se
escribe un carácter.

**Una ficha** (`cards[h]`) es una lista de siete números:

```
[estabilidad, dificultad, vence, último repaso, repasos, fallos, última edición]
```

`repasos` vale 0 cuando recién se vio y -1 cuando se deshizo el aprendizaje. La
última posición es la fecha de edición: decide qué copia gana al combinar.

**`meta`** guarda los ajustes y lo poco que no sale de las fichas:

| Campo | Qué es |
|---|---|
| `lang`, `script`, `newPerDay`, `autoAudio`, `simple`, `pieces`, `write` | Ajustes. Llevan una sola fecha (`updated`): gana el cambio más nuevo |
| `days` | Días en que se estudió (para la racha y el calendario). Se combinan por unión |
| `day`, `newToday`, `newUpdated` | Cuántos ítems nuevos van hoy |
| `favs` | Favoritos: `hanzi → [marcado, fecha]`. Gana el cambio más nuevo de cada uno |
| `pet` | Compañeros: con quién estudiás (`on`), desde cuánta XP (`since`), lo que juntó cada uno (`xp`) y cuándo cambiaste (`at`) |
| `resetAt` | Fecha del último «Reiniciar progreso»: nada anterior sobrevive |

**Claves de `localStorage`**: `hp1.cards` y `hp1.meta` son el progreso (lo que
entra en una copia). `hp1.voice` (voz elegida), `hp1.games` (mejor partida de cada
juego) y `hp1.community.<url>` (sesión anónima del ranking), `hp1.account.<url>` (sesión de la cuenta), `hp1.invite` (cuándo se escondió la invitación de Hoy), `hp1.accountSeen` (última cuenta que entró, para avisar una sola vez) son de cada dispositivo y no
viajan en la copia.

## Qué se guarda y qué se calcula

Regla del proyecto: **el juego se calcula a partir de las fichas**. Así no hay
nada que pueda desincronizarse.

| Qué | De dónde sale |
|---|---|
| XP | 10 por ficha aprendida + 5 por cada repaso (hasta 12 repasos): `stats()` |
| Nivel | `levelFloor(n) = 60·n·(n-1)/2` XP para llegar al nivel `n` |
| Meta del día | El doble de «ítems nuevos por día» |
| Racha y días de descanso | `streakInfo()`, a partir de `meta.days`. Cada 3 días se gana un descanso (hasta 3) |
| Medallas | `MEDALS`: cada una es una condición sobre `gameState()` |
| Forma y nivel de cada compañero | Su XP: lo guardado en `meta.pet.xp` más lo ganado desde `since` si es el activo |
| Qué compañeros están disponibles | Uno nuevo cuando el anterior llega a su última forma |

El «día de estudio» cambia a las 4 de la mañana (`dayKey`).

## Vistas y rutas

La dirección decide la vista (`route`). `render()` vuelve a dibujar todo: no hay
estado escondido en el DOM, salvo dentro de una vista mientras se usa.

| Dirección | Vista |
|---|---|
| `#hoy` | Tablero: repasar, aprender, juegos, medallas, frase del día |
| `#aprender`, `#repasar`, `#repasar-favoritos`, `#repasar-dificiles` | Sesiones de estudio |
| `#jugar-parejas`, `#jugar-armar` | Minijuegos |
| `#lista`, `#frases`, `#gramatica` | Lista con buscador, frases hechas, gramática y sonidos |
| `#perfil`, `#reglas`, `#ajustes` | Perfil, reglas del juego, ajustes |

Mientras hay una sesión (`session`, de tipo `learn`, `review`, `summary` o
`game`), `body[data-view="estudio"]` esconde la cabecera y las pestañas y ajusta
todo al alto de la pantalla.

## Varias pestañas, cuenta y ranking

Son cuatro mecanismos separados:

1. **Varias pestañas en el mismo navegador.** Cada pestaña guarda en
   `localStorage`; las demás se enteran por el evento `storage` y combinan
   (`adoptStored`). Funciona siempre.
2. **Cuenta de la versión Artifact.** Cuando la página corre como Artifact de
   claude.ai, `initRemote` conecta una base por usuario: 64 documentos con las
   fichas y uno con `meta`. `pull` baja y combina; `flush` sube lo que cambió, y
   no sube nada hasta que hubo una lectura completa (`sync.ready`).
3. **Cuenta propia (Supabase).** En la página publicada, quien entra con Google
   o con un código por mail (`HP_AUTH`, en `community.js`) usa la misma
   sincronización que el punto 2: `supabaseCol` traduce `get`, `set`,
   `update` y `delete` a la tabla `progress` (una fila por documento).
   `initAccount` la conecta al arrancar y `accountChanged` la conecta o la
   suelta cuando se entra, se sale o se cambia de cuenta en otra pestaña.
   `accountInvite` es la invitación de Hoy y `loginControls`, los botones de
   entrar que comparte con Ajustes y el ranking. Con `googleClientId` el botón
   es el oficial de Google (`googleButton`, sin redirección); si no carga, queda
   el de redirección. La primera vez que una cuenta entra en un navegador, la app
   pide el mail de bienvenida (`HP_AUTH.welcome`, función
   `supabase/functions/bienvenida`), que la base manda una sola vez por cuenta. En el
   servidor, `hanzi_save_doc` también deja ganar la ficha más nueva. Dentro de un
   iframe (la versión Artifact) no hay cuenta: ahí manda el punto 2.
4. **Ranking** (`community.js`). Opcional. Solo publica un alias, la XP y la
   cantidad de fichas; nunca las fichas. Con cuentas activas, publicar pide
   entrar; sin cuentas (versión Artifact), usa una sesión anónima.

En todos los casos la combinación es la misma: de cada ficha gana la editada más
tarde, y nada anterior al último reinicio sobrevive. Cómo crear el proyecto de
Supabase: [supabase/README.md](../supabase/README.md).

## Sin conexión

`sw.js` es un *service worker* que guarda una copia de los archivos de la app.
Con red siempre pide lo nuevo, así una versión vieja nunca tapa a la publicada;
sin red (o si la red no contesta en 5 segundos) usa la última copia. Solo se
ocupa de los archivos de la app: las tipografías, las sílabas grabadas y los
servicios externos van por su cuenta.

Los trazos se guardan a medida que se ven; el botón de Ajustes los baja todos.
Si agregás un archivo que la app necesita para arrancar, sumalo a `CORE` en
`sw.js`. El registro se hace solo en la página publicada (la que tiene
`<link rel="manifest">`), no en el Artifact.

## Estilos

- **Colores y medidas** son variables en `:root`, al principio de `styles.css`:
  papel navy, acento celeste, rojo de sello, y `--p0` a `--p5` para las piezas.
- **Botones «sello»**: tienen un canto inferior (`--lift`) que se aplasta al
  apretar. Lo usan `.btn`, las notas del repaso y las fichas de los juegos.
- **Movimiento**: un solo bloque, comentado, con tres ideas: tocar es estampar,
  lo ganado se estampa, lo demás entra corto. Todo va dentro de
  `@media (prefers-reduced-motion: no-preference)`.
- **Texto chino**: `zhWord(zh, py, texto)` arma el bloque de caracteres, pinyin y
  traducción (clase `.zw`).

## Pruebas

- `node tests/data.mjs` valida el currículo: orden, dependencias, traducciones.
- `node build/check_frases.mjs` valida frases y ejemplos.
- `node tests/e2e.mjs` usa la app en un Chrome o Edge sin ventana, a varios
  tamaños de pantalla. `tests/browser.mjs` levanta un servidor propio y un perfil
  temporal, así que no toca el progreso de nadie.

Cada sección de `e2e.mjs` es una función (`busqueda`, `repaso`, `mascota`,
`juegos`…) y se puede correr sola: `node tests/e2e.mjs juegos`. Para sumar una,
escribí la función y agregala a la lista `parts` del final. Lo habitual es
preparar un estado en `localStorage` con `p.storage(...)`, usar la página con
`p.click`, `p.clickText` y `p.eval`, y afirmar con `ok(condición, 'qué se
esperaba')`. `window.HP` expone lo necesario para mirar el estado desde una
prueba (`items`, `cards()`, `meta()`, `session()`).

Variables: `BROWSER_PATH` (ruta del navegador), `HP_TEST_PORT` y `HP_CDP_PORT`
(si los puertos por defecto están ocupados).

## Publicación

- **Página pública**: cada push a `main` publica la carpeta `app/` en GitHub
  Pages (`.github/workflows/pages.yml`).
- **Artifact**: `python -I build/make_artifact.py --app app --out dist/hanzi-por-piezas.html`
  arma una sola página con estilos y script incrustados. Toma de `index.html`
  solo lo marcado entre `head:start`/`head:end` y `body:start`/`body:end`.

## Recetas

### Sumar una medalla

En `MEDALS` (`app/app.js`), una línea:

```js
['书', 'Lector', 'Aprendé 300 caracteres', g => g.st.chars >= 300, 'shū', 'Reader', 'Learn 300 characters'],
```

Carácter del sello, nombre, cómo se gana, condición, pinyin, y nombre y
descripción en inglés. La condición recibe `gameState()`. Reglas, Hoy y Perfil la
muestran solas. Actualizá la cantidad en la prueba de Reglas (`rules.medals`).

### Sumar un compañero

1. Agregá su id a `PET_IDS` y su entrada a `PETS`: nombre, pinyin, comida y cinco
   formas `[nivel, caracteres, pinyin, nombre, descripción, name]`.
2. Dibujalo en `PET_ART`: una función que recibe la forma (0 a 4) y devuelve
   `{ body, back, front, dy }` en SVG, sobre un lienzo de 120×108. `body` va
   detrás de la cara, `front` adelante, y `dy` baja o sube la cara.
3. Dale color en `styles.css` con `.mascot.p-<id>` (y `.s4` para la última forma).

Se desbloquea solo, después del último de la lista.

### Sumar una frase o un ejemplo

Ver [CONTRIBUTING](../CONTRIBUTING.md#aportar-contenido): se edita
`build/frases.json` o `build/ejemplos.json` y se corre
`node build/check_frases.mjs --write`.

### Sumar un minijuego

1. Definilo en `GAMES` (nombre en chino, pinyin, español e inglés, y la consigna).
2. En `startGame(id)` armá su estado: un objeto con `type: 'game'`, `game: id`,
   `misses`, `t0` y `end: null`.
3. Escribí su vista (como `viewParejas`) y sumala a `viewGame`. Al terminar,
   llamá a `gameOver(s)`: guarda la mejor partida y muestra el final.
4. Agregalo a `gamesCard` (Hoy) y a la tarjeta «Juegos» de Reglas.

Los juegos son práctica libre: no llaman a `setCard` ni a `markStudied`.

### Sumar un ajuste

1. Valor por defecto en `defaultMeta()`.
2. Validación en `cleanMeta()` (lo que no pasa, se descarta al cargar o importar).
3. Su clave en `SETTINGS`, para que viaje entre pestañas y dispositivos.
4. El control en `viewAjustes`, que termina con `touchMeta()`.

Si el ajuste es propio del dispositivo (como la voz), guardalo aparte en
`localStorage` y no en `meta`.

### Sumar una vista

Escribí `viewAlgo()` (devuelve una lista de elementos), sumá su nombre a la
lista de `route()` y su caso a `render()`. Si es una pantalla de estudio, tiene
que entrar en una sola pantalla.

### Cambiar un texto de festejo o logro

Usá `zhWord(caracteres, pinyin, tr('español', 'english'))`. Verificá el pinyin
con un diccionario: va con tonos marcados y sin números.
