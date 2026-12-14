# Hanzi por piezas

**Español** · [English](README.en.md)

[![Pruebas](https://github.com/mauroemartinez/hanzi-por-piezas/actions/workflows/tests.yml/badge.svg)](https://github.com/mauroemartinez/hanzi-por-piezas/actions/workflows/tests.yml)
[![Publicación](https://github.com/mauroemartinez/hanzi-por-piezas/actions/workflows/pages.yml/badge.svg)](https://github.com/mauroemartinez/hanzi-por-piezas/actions/workflows/pages.yml)
[![Licencia](https://img.shields.io/badge/licencia-AGPL--3.0-blue?style=flat-square)](LICENSE)
![Último cambio](https://img.shields.io/github/last-commit/mauroemartinez/hanzi-por-piezas?style=flat-square&label=%C3%BAltimo%20cambio)

<!-- lenguajes:inicio -->
![JavaScript 79.6%](https://img.shields.io/badge/JavaScript-79.6%25-f1e05a?style=flat-square&logo=javascript&logoColor=black)
![CSS 11.3%](https://img.shields.io/badge/CSS-11.3%25-663399?style=flat-square&logo=css&logoColor=white)
![Python 5.2%](https://img.shields.io/badge/Python-5.2%25-3572A5?style=flat-square&logo=python&logoColor=white)
![HTML 1.7%](https://img.shields.io/badge/HTML-1.7%25-e34c26?style=flat-square&logo=html5&logoColor=white)
![PLpgSQL 1.6%](https://img.shields.io/badge/PLpgSQL-1.6%25-336790?style=flat-square&logo=postgresql&logoColor=white)
![TypeScript 0.7%](https://img.shields.io/badge/TypeScript-0.7%25-3178c6?style=flat-square&logo=typescript&logoColor=white)
<!-- lenguajes:fin -->

Página para aprender chino mandarín en la que **ninguna palabra aparece antes que
sus caracteres, y ningún carácter antes que las piezas con las que se escribe**.
Dentro de cada nivel, la lista sigue el orden de frecuencia.

Autor: [github.com/mauroemartinez](https://github.com/mauroemartinez)

**Usala:** <https://mauroemartinez.github.io/hanzi-por-piezas/> · **Sumate:** [cómo colaborar](CONTRIBUTING.md) · **Qué viene:** [ROADMAP](ROADMAP.md) · **Cómo está hecha:** [mapa del código](docs/arquitectura.md)

## Qué tiene

- **13.141 ítems en orden de estudio**: las palabras del HSK 3.0 (temario 2026,
  niveles 1 a 7-9), los 3.034 caracteres que usan y las 208 piezas (componentes)
  que se repiten en ellos. Una etapa final, «Extra», junta las palabras de listas
  HSK anteriores que el temario nuevo dejó afuera.
- **Trazos** de cada carácter: el glifo se dibuja con cada pieza en su color, se
  puede ver la animación del orden de escritura y practicar dibujando.
- **Repaso espaciado** con el algoritmo FSRS-4.5: cada ficha vuelve justo antes
  de que se olvide. Se puede repasar reconociendo o escribiendo de memoria. El
  repaso de cada día sale mezclado (un ítem nunca queda pegado a sus piezas), la
  última nota se puede deshacer y «Hoy» muestra cuánto repaso viene en la semana.
- **Significados en inglés o en español**. El español cubre las etapas HSK 1 a 4
  completas y todas las piezas (2.843 ítems), además de la pista de etimología
  de sus caracteres (1.152); el resto se muestra en inglés.
- **Juego**: XP y niveles, meta diaria, racha de días con días de descanso (cada
  3 días seguidos se gana uno, hasta 3, y cubre un día sin estudiar), racha de
  aciertos en el repaso y veintidós medallas. Todo se calcula a partir de las fichas.
- **Para estudiar cómodo**: deslizar la tarjeta (derecha «Bien», izquierda «Otra
  vez»), volver a la ficha anterior, tarjetas completas o simples, pronunciación
  automática, favoritos con estrella y repasos de favoritos y de difíciles.
- **Reglas**: una sección explica todo en detalle, de los repasos a las rachas.
- **Frases y refranes** (desde Lista o desde la «Frase del día»): chengyu,
  refranes y deseos con su historia. Se marcan cuando ya sabés sus caracteres.
- **Compañeros**: empezás con 小饺, un dumpling que crece en cinco formas con lo que
  estudiás, cambia de humor según el día y te habla en chino si lo tocás. Cuando
  llega a su última forma se suman 小包 (bao), 圆圆 (tangyuan) y 饼饼 (pastel de
  luna), cada uno con su propio nivel.
- **Juegos**: 配对 Parejas (unir cada carácter con su significado) y 拼字 Armar
  (elegir las piezas que forman un carácter). Son práctica libre con lo que ya
  aprendiste: no cambian los repasos ni la racha.
- **Lo chino se lee en chino**: nombres, festejos y medallas van con los
  caracteres arriba, el pinyin abajo y la traducción en español o inglés.
- **Sin conexión y como app**: la página queda guardada en el dispositivo y se
  puede instalar desde el navegador. En Ajustes se pueden guardar todos los
  trazos y elegir la voz y la velocidad de la pronunciación.
- **Perfil**: XP, fichas, medallas y un calendario de racha con 火 (estudiaste) y
  冰 (día de descanso), y un ranking opcional por XP.
- **Cuenta**: entrando con Google (o con un código por mail), el progreso se
  guarda en la nube y se sigue en cualquier dispositivo. Si ya estudiaste en ese
  navegador, al entrar se sube solo. Sin cuenta, todo queda
  en el navegador.
- **Gramática y sonidos** (desde Lista o Reglas): ejemplos simples y más
  avanzados con usos, pinyin y traducción. Podés comparar grabaciones de sílabas
  y escuchar las oraciones con una voz de mandarín del dispositivo.
- **Escritura simplificada o tradicional**: elegí en Ajustes qué forma va
  primero. Podés buscar por las dos y practicar la que elegiste si tiene trazos.
- **Reportar errores** desde Ajustes o una ficha: abre tu aplicación de correo
  con el hanzi y el pinyin preparados para revisar antes de enviar.
- **Búsqueda** por carácter, por significado o por pinyin: sin tonos (`hao`), con
  el tono en número (`hao3`, `zai4jian4`) y con `v` en lugar de `ü` (`nv`).
- El progreso se guarda en el navegador y se puede tener la página abierta en
  más de una pestaña. Para pasarlo a otro dispositivo, se descarga una copia y se
  carga allá.
- **Guardado más seguro**: valida las copias, avisa si el navegador no puede
  guardar y sincroniza las acciones de deshacer y reiniciar entre pestañas.

Lo que viene está en el [ROADMAP](ROADMAP.md). Para colaborar, mirá
[CONTRIBUTING](CONTRIBUTING.md).

## Cómo usarla

Está publicada en <https://mauroemartinez.github.io/hanzi-por-piezas/>. Cada push
a `main` la vuelve a publicar (`.github/workflows/pages.yml`).

Para correrla en la computadora: la carpeta `app/` es la página completa. Alcanza con abrir `app/index.html`, o
servirla:

```
python -I build/serve.py
```

y abrir <http://localhost:8765>. Es lo mismo que `python -m http.server`, pero
sin caché: al recargar siempre se ve lo que hay en el disco.

En VS Code, con el servidor prendido, abrir `.vscode/vista-previa.html` muestra
la página en el navegador integrado del editor (lo configura
`.vscode/settings.json`).

La página publicada se puede instalar desde el navegador y funciona sin
conexión: guarda una copia de sí misma, y en Ajustes se pueden bajar todos los
trazos. Las tipografías y las sílabas grabadas sí se piden a internet; sin
conexión se usan las letras del sistema y la voz del dispositivo.

## Cómo se arma el orden

`build/build_data.py` genera `app/data.js`, `app/es.js`, `app/strokes/` y
`app/strokes-traditional/`:

1. Toma las palabras de cada nivel HSK ordenadas por frecuencia.
2. Antes de cada palabra emite los caracteres que le faltan, y antes de cada
   carácter, sus piezas (según la descomposición de Make Me a Hanzi).
3. Una pieza que no es carácter HSK entra solo si se reutiliza en dos o más
   caracteres. Los caracteres de hasta tres trazos y los pictogramas simples
   (日, 月, 木…) se aprenden enteros.

Lo que se cura a mano vive en `build/`:

| Archivo | Qué tiene |
|---|---|
| `pieces.json` | Glosas de las piezas (inglés y español) y su pinyin |
| `es.json` | Significados en español: `{hanzi: "acepción; acepción"}` |
| `es_etymology.json` | Pistas de etimología en español: `{hanzi: "pista"}` |
| `PRIMARY_READING` (en `build_data.py`) | Lectura principal de los ítems con varias, cuando la automática no es la que se estudia (喝 es *hē*, «beber») |

En `es.json` el punto y coma separa acepciones y no se usa para otra cosa: la
página corta la glosa ahí. Para seguir traduciendo, `--dump-band N` lista los
ítems de una etapa y marca con `*` las glosas y las pistas que faltan.

### Regenerar los datos

Las fuentes no están en el repositorio (36 MB). Se bajan una vez:

```
mkdir -p sources/hsk sources/mmah-dict sources/mmah-graphics
curl -fL -o sources/hsk/complete.min.json https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/complete.min.json
curl -fL -o sources/mmah-dict/dictionary.txt https://raw.githubusercontent.com/skishore/makemeahanzi/master/dictionary.txt
curl -fL -o sources/mmah-graphics/graphics.txt https://raw.githubusercontent.com/skishore/makemeahanzi/master/graphics.txt
```

y después:

```
python -I build/build_data.py --hsk sources/hsk/complete.min.json --dict sources/mmah-dict/dictionary.txt --graphics sources/mmah-graphics/graphics.txt --pieces build/pieces.json --es build/es.json --es-etymology build/es_etymology.json --out app
```

`build/make_artifact.py` arma en `dist/` la versión que se publica como Artifact
(la misma página, con estilos y script incrustados).

## Pruebas

Para validar el currículo sin navegador ni conexión:

```
node tests/data.mjs
```

Comprueba el orden de las dependencias, las traducciones generadas, los totales
por etapa y los archivos de trazos.

`tests/e2e.mjs` abre la página en un Chrome o Edge sin ventana y la usa como una
persona: busca, aprende, repasa, deshace una nota, escribe un carácter con el
puntero, trabaja en dos pestañas a la vez y sincroniza contra una cuenta
simulada. Solo necesita Node 22 o más nuevo y Python:

```
node tests/e2e.mjs
```

Levanta su propio servidor (puerto 8799) y usa un perfil de navegador temporal,
así que no toca el progreso guardado de nadie. Si no encuentra el navegador, se
le indica la ruta con la variable `BROWSER_PATH`.

Incluye regresiones de copias malformadas, almacenamiento lleno, deshacer entre
pestañas y estudio sin CDN. Revisa el aprendizaje, el repaso y el resumen a
320×568, 360×740, 390×844, 1280×720 y 1366×768. Para ejecutar solo una sección:

```
node tests/e2e.mjs copias deshacerSincronizado
```

Si los puertos están ocupados, usá `HP_TEST_PORT` y `HP_CDP_PORT`. Las pruebas
se niegan a reutilizar otro servidor o navegador. El workflow
`.github/workflows/tests.yml` ejecuta los controles en cada pull request y push
a `main`. Hanzi Writer va incluido en `app/vendor/`, así que las pruebas no dependen del CDN.

### Compatibilidad del progreso

Las copias anteriores de la app siguen siendo válidas. Las fichas nuevas llevan
una séptima posición con la fecha de edición: así deshacer se sincroniza sin
cambiar la fecha del último repaso que usa FSRS. `meta.newUpdated` versiona el
contador diario, incluyendo los descuentos al volver a una ficha anterior.
Al actualizar, recargá las demás pestañas para que todas usen la misma versión.

### Cuentas, progreso en la nube y ranking

Usan un proyecto de Supabase exclusivo para Hanzi. El paso a paso (crear el
proyecto, correr `supabase/schema.sql`, activar Google y pasar las claves) está
en [supabase/README.md](supabase/README.md). La app solo lleva la URL y la
**clave publicable**, en `app/community-config.js`. Sin eso, la app anda igual y
guarda todo en el navegador.

Mirar el ranking no pide nada; para publicar el puntaje hay que entrar con la
cuenta. El ranking es amistoso: cada navegador informa sus XP y la base valida
el rango, no el historial de estudio. Desde Perfil se puede actualizar o retirar
el puntaje. Antes de abrir el ranking a una audiencia grande, conviene revisar
los límites de alta de Supabase.

## Cómo apoyar el proyecto

Hanzi por piezas es libre, gratis y sin publicidad. Se puede ayudar de muchas
maneras, con o sin saber programar:

- **Reportar un error** o una traducción rara: desde Ajustes o desde cualquier
  ficha, o con un [issue](https://github.com/mauroemartinez/hanzi-por-piezas/issues/new/choose).
- **Traducir** lo que falta (HSK 5 en adelante), **escribir oraciones de
  ejemplo** o **sumar frases hechas**: son archivos de texto en `build/`.
- **Programar** algo del [ROADMAP](ROADMAP.md) o arreglar un error.
- **Compartirla** y dejarle una estrella al repositorio.

### Contribuir con código

![Cómo se recibe una colaboración: fork, rama, cambios y pruebas, pull request, pruebas automáticas, revisión en Globalaize, merge y publicación](docs/como-colaborar.svg)

Cualquiera puede proponer un cambio. Nadie de afuera sube directo a este
repositorio: se trabaja en una copia propia (un *fork*) y se manda un *pull
request*, que revisamos en Globalaize.

1. **Hacé un fork** con el botón «Fork» de GitHub y **cloná tu copia**:

   ```
   git clone https://github.com/TU-USUARIO/hanzi-por-piezas.git
   cd hanzi-por-piezas
   git remote add upstream https://github.com/mauroemartinez/hanzi-por-piezas.git
   ```

2. **Traé lo último** y **creá una rama** para tu cambio:

   ```
   git pull upstream main
   git switch -c mi-cambio
   ```

3. **Hacé los cambios** y miralos andando con `python -I build/serve.py`, que
   abre la app en <http://localhost:8765>.
4. **Corré las pruebas**; tienen que pasar todas:

   ```
   node tests/data.mjs
   node build/check_frases.mjs
   node tests/e2e.mjs
   ```

5. **Subí la rama y abrí el pull request** contra `main`:

   ```
   git add -A
   git commit -m "Qué cambia para quien usa la app"
   git push -u origin mi-cambio
   ```

   GitHub te muestra el botón para abrirlo. Contá qué problema resuelve.
6. **Lo revisamos en Globalaize.** Las pruebas corren solas en GitHub. Si hace
   falta pedimos ajustes (sumás commits a la misma rama); cuando está bien lo
   aceptamos, lo mergeamos a `main` y la página se publica sola.

Para algo grande, abrí antes un issue y lo charlamos. El detalle de cada paso,
las reglas del código y cómo aportar contenido están en
[CONTRIBUTING.md](CONTRIBUTING.md). Documentación:

| Documento | Para qué |
|---|---|
| [CONTRIBUTING.md](CONTRIBUTING.md) | Cómo colaborar: issues, contenido, código y pull requests |
| [ROADMAP.md](ROADMAP.md) | Reglas de diseño, lo pendiente y lo hecho |
| [Tecnologías y por qué](#tecnologías-y-por-qué) | Qué usa la app y por qué cada cosa |
| [docs/arquitectura.md](docs/arquitectura.md) | Mapa del código, qué se guarda y recetas para cambios comunes |
| [docs/guia-de-traduccion.md](docs/guia-de-traduccion.md) | Criterios para traducir al español |
| [docs/instalar.md](docs/instalar.md) | Cómo instalarla como app en Android, iPhone y la compu |
| [docs/voces.md](docs/voces.md) | Cómo sumar voces de mandarín en Windows, Mac, iPhone, Android y Linux |
| [supabase/README.md](supabase/README.md) | Paso a paso del proyecto de Supabase: cuentas, progreso en la nube y ranking |

## Tecnologías y por qué

![Cómo funciona Hanzi por piezas: la app corre en el navegador; GitHub Pages la publica, Supabase guarda el progreso de quien entra con su cuenta, Google se usa para entrar y jsDelivr sirve las grabaciones](docs/como-funciona.svg)

Se elige lo más simple que alcance: cuanto menos haya que instalar y mantener,
más fácil es sumarse al proyecto y más dura la app sin tocarla. **Esta tabla se
mantiene al día**: si un cambio suma, saca o reemplaza una tecnología, se
actualiza acá con su porqué.

**La app (lo que corre en el navegador)**

| Tecnología | Para qué | Por qué esta |
|---|---|---|
| <img src="https://cdn.simpleicons.org/html5" width="16" height="16" alt=""> <img src="https://cdn.simpleicons.org/css" width="16" height="16" alt=""> <img src="https://cdn.simpleicons.org/javascript" width="16" height="16" alt=""> HTML, CSS y JavaScript, sin framework | Toda la interfaz (`app/`) | Sin dependencias ni paso de compilación: se edita un archivo y se recarga. Carga rápido en celulares modestos y cualquiera puede leer el código. |
| 💾 `localStorage` | Guardar el progreso en el navegador | Anda sin cuenta y sin conexión; el progreso es de la persona desde el primer minuto. |
| <img src="https://cdn.simpleicons.org/pwa" width="16" height="16" alt=""> Service worker y manifest (PWA) | Usarla sin conexión e instalarla | Viene con el navegador, sin librerías. Red primero, así nunca queda una versión vieja. |
| ✍️ [Hanzi Writer](https://hanziwriter.org/) | Animar y practicar trazos | Es la referencia para trazos chinos en la web, MIT y liviana. Va copiada en `app/vendor/` para que funcione sin conexión. |
| 🧠 FSRS-4.5 | Decidir cuándo repasar cada ficha | El algoritmo de repaso espaciado abierto más preciso hoy. Son pocas líneas en `app.js`, sin librería. |
| 🔊 Web Speech API | Pronunciar palabras y oraciones | Viene con el navegador y con voces de mandarín del sistema; sin servidores ni costo. |
| 🎙️ <img src="https://cdn.simpleicons.org/jsdelivr" width="16" height="16" alt=""> Grabaciones de [audio-cmn](https://github.com/hugolpz/audio-cmn) | Escuchar cada sílaba en sus cuatro tonos (tabla de pinyin) y, si se elige «Grabada», 7.446 palabras y caracteres | Voces de personas reales para comparar tonos, con licencia libre, servidas desde jsDelivr. Si no hay grabación o internet, habla la voz del dispositivo. |
| <img src="https://cdn.simpleicons.org/googlefonts" width="16" height="16" alt=""> IBM Plex Sans y Mono, Barlow Condensed | Tipografías | Las de la marca Globalaize; abiertas y legibles en pantallas chicas. |

**Cuentas y nube**

| Tecnología | Para qué | Por qué esta |
|---|---|---|
| <img src="https://cdn.simpleicons.org/supabase" width="16" height="16" alt=""> <img src="https://cdn.simpleicons.org/postgresql" width="16" height="16" alt=""> [Supabase](https://supabase.com) (PostgreSQL, Auth, reglas RLS) | Cuentas, progreso en la nube y ranking | PostgreSQL de verdad con reglas por fila: cada cuenta ve solo lo suyo sin escribir un servidor. Plan gratis suficiente y datos exportables. La app le habla directo a su API, sin librería. |
| <img src="https://cdn.simpleicons.org/google" width="16" height="16" alt=""> Google Identity Services | Botón «Continuar con Google» | La forma de entrar con menos fricción, y su ventana muestra la app y no la dirección de Supabase. Si no carga, queda la redirección de Supabase. |
| <img src="https://cdn.simpleicons.org/supabase" width="16" height="16" alt=""> <img src="https://cdn.simpleicons.org/resend/000000/ffffff" width="16" height="16" alt=""> Supabase Edge Functions y [Resend](https://resend.com) | Mail de bienvenida (listo, sin activar) | Corre en el mismo proyecto, sin servidor propio; Resend tiene plan gratis y buena entrega. |

**Publicación y desarrollo**

| Tecnología | Para qué | Por qué esta |
|---|---|---|
| <img src="https://cdn.simpleicons.org/githubpages/222222/ffffff" width="16" height="16" alt=""> GitHub Pages | Publicar la página | Gratis, sin servidor, y se publica sola con cada cambio en `main`. |
| <img src="https://cdn.simpleicons.org/githubactions" width="16" height="16" alt=""> GitHub Actions | Correr las pruebas en cada pull request | Integrado al repositorio: nadie mergea algo que rompe la app. |
| <img src="https://cdn.simpleicons.org/nodedotjs" width="16" height="16" alt=""> Node 22 o más nuevo | Pruebas y controles (`tests/`, `build/*.mjs`) | Ya trae lo necesario (`fetch` y `WebSocket`): no hace falta `npm install`. |
| <img src="https://cdn.simpleicons.org/googlechrome" width="16" height="16" alt=""> Chrome o Edge sin ventana (protocolo DevTools) | Pruebas de punta a punta (`tests/e2e.mjs`) | Usa la app como una persona en un navegador real, sin sumar Playwright ni Puppeteer. |
| <img src="https://cdn.simpleicons.org/python" width="16" height="16" alt=""> Python 3 | Armar los datos, servidor local y versión Artifact (`build/*.py`) | Ideal para procesar los diccionarios una vez; solo usa la biblioteca estándar (ver [`requirements.txt`](requirements.txt)). |

## Datos de terceros y licencias

Los archivos generados en `app/` derivan de estas fuentes y conservan sus
licencias:

| Dato | Fuente | Licencia |
|---|---|---|
| Vocabulario, niveles HSK y frecuencia | [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) | MIT |
| Definiciones en inglés | [CC-CEDICT](https://cc-cedict.org/) | CC BY-SA 4.0 |
| Descomposición y etimología (`dictionary.txt`) | [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) | LGPL 3 o posterior |
| Trazos (`graphics.txt`) | Make Me a Hanzi, a partir de las fuentes Arphic | Arphic Public License |
| Animación y práctica de trazos | [Hanzi Writer](https://hanziwriter.org/) | MIT |
| Grabaciones por sílaba y tono | [audio-cmn](https://github.com/hugolpz/audio-cmn), Chen Wang, Hugo Lopez y Nicolas Vion | CC BY-SA |
| Grabaciones de palabras (voz «Grabada») | [audio-cmn](https://github.com/hugolpz/audio-cmn), Yue Tan, Nicolas Vion y Hugo Lopez | CC BY-SA |
| Repaso espaciado | [FSRS-4.5](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm) | — |

Los textos completos de esas licencias están en [`LICENSES/`](LICENSES/).

### Licencia del proyecto

- **Código** (`app/*.js`, `app/*.css`, `app/index.html`, `build/*.py`, `tests/`):
  [AGPL 3.0 o posterior](LICENSE). Podés usarlo, modificarlo y publicarlo, siempre
  que tu versión también sea libre bajo la misma licencia.
- **Traducciones al español** (`build/es.json`, `build/es_etymology.json`):
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), igual que las
  definiciones de CC-CEDICT de las que derivan en parte.
- **Datos de terceros** (trazos, diccionario, vocabulario): cada uno conserva su
  licencia original, detallada arriba. Se distribuyen junto al código como obras
  separadas, no quedan bajo la AGPL.
