# Cómo colaborar

¡Gracias por querer sumar! Hanzi por piezas es libre y gratis, y cualquier ayuda
sirve: usarla y avisar lo que falla, corregir una traducción, escribir oraciones
de ejemplo o programar.

- [Formas de apoyar](#formas-de-apoyar)
- [Antes de empezar](#antes-de-empezar)
- [Tu primer pull request, paso a paso](#tu-primer-pull-request-paso-a-paso)
- [Aportar contenido](#aportar-contenido) (traducciones, frases, ejemplos)
- [Aportar código](#aportar-código)
- [Qué se revisa en un pull request](#qué-se-revisa-en-un-pull-request)
- [Privacidad y seguridad](#privacidad-y-seguridad)
- [Licencia](#licencia)

## Formas de apoyar

**Sin programar**

- **Usala y contanos qué falla.** Desde Ajustes, o desde el detalle de cualquier
  ficha, el botón «Reportar un error» arma un mail con el carácter y el pinyin ya
  cargados. También podés [abrir un issue](https://github.com/mauroemartinez/hanzi-por-piezas/issues/new/choose).
- **Proponé ideas.** Mirá primero el [ROADMAP](ROADMAP.md): si no está, abrí un
  issue con la plantilla «Proponer una idea».
- **Compartila** con alguien que esté estudiando chino, y dejale una estrella al
  repositorio: ayuda a que otros lo encuentren.

**Con contenido** (no hace falta saber programar, solo editar un archivo de texto)

- **Traducir** significados del HSK 5 en adelante, que todavía están en inglés.
- **Escribir oraciones de ejemplo** para las fichas que no tienen.
- **Sumar frases hechas** (chengyu, refranes y deseos) con su historia.
- **Corregir** una traducción, un pinyin o una pista de etimología.

**Con código**

- Arreglar un error, sumar una prueba, mejorar la accesibilidad o encarar algo
  del ROADMAP. El [mapa del código](docs/arquitectura.md) dice dónde está cada
  cosa y trae recetas para los cambios más comunes.

## Antes de empezar

- Leé las **reglas de diseño** del [ROADMAP](ROADMAP.md). Son pocas y se respetan
  siempre: el estudio entra en una sola pantalla, el juego se calcula a partir de
  las fichas, y lo chino se muestra con los caracteres arriba y el pinyin abajo.
- Para algo grande (una vista nueva, un cambio en cómo se guarda el progreso),
  **abrí primero un issue** y lo charlamos. Así nadie trabaja de más.
- Los cambios chicos van directo como pull request.

## Tu primer pull request, paso a paso

![Cómo se recibe una colaboración: fork, rama, cambios y pruebas, pull request, pruebas automáticas, revisión en Globalaize, merge y publicación](docs/como-colaborar.svg)

Necesitás [Git](https://git-scm.com/), [Node](https://nodejs.org/) 22 o más
nuevo, [Python](https://www.python.org/) 3 y Chrome o Edge. No hay nada que
instalar con `npm` ni con `pip`: la app es HTML, CSS y JavaScript sin
dependencias, y los scripts de Python usan solo la biblioteca estándar (lo dice
[`requirements.txt`](requirements.txt)).

**1. Hacé un fork y clonalo.** En GitHub, tocá «Fork» arriba a la derecha del
repositorio. Después:

```
git clone https://github.com/TU-USUARIO/hanzi-por-piezas.git
cd hanzi-por-piezas
git remote add upstream https://github.com/mauroemartinez/hanzi-por-piezas.git
```

**2. Creá una rama** con un nombre que diga qué hacés:

```
git switch -c ejemplos-hsk2
```

**3. Corré la app** y probá tu cambio mientras lo hacés:

```
python -I build/serve.py
```

Abrí <http://localhost:8765>. El servidor no usa caché: al recargar siempre ves
lo que hay en el disco.

**4. Corré las pruebas.** Tienen que quedar todas en verde:

```
node tests/data.mjs
node build/check_frases.mjs
node tests/e2e.mjs
```

La última abre la app en un navegador sin ventana y la usa como una persona.
Tarda unos minutos; mientras trabajás podés correr solo una sección, por ejemplo
`node tests/e2e.mjs juegos mascota`. Si no encuentra el navegador, indicale la
ruta con la variable `BROWSER_PATH`.

**5. Hacé el commit.** Mensajes en español, que digan qué cambia para quien usa
la app:

```
git add -A
git commit -m "Ejemplos: 40 oraciones nuevas para fichas del HSK 2"
```

**6. Subí la rama y abrí el pull request:**

```
git push -u origin ejemplos-hsk2
```

GitHub te muestra un botón para abrir el pull request contra `main`. La
plantilla te pide dos cosas: qué problema resuelve el cambio y qué verificaste.

**7. Revisión.** GitHub Actions corre solo las mismas pruebas (currículo, frases,
la app en Chrome y el armado del Artifact). Si algo falla, el detalle queda en la
pestaña «Checks» del pull request. Después lo revisamos en Globalaize; si
pedimos cambios, sumá commits a la misma rama y el pull request se actualiza
solo.

**8. Publicación.** Cuando lo aceptamos, lo mergeamos a `main` y la página se
publica sola en <https://mauroemartinez.github.io/hanzi-por-piezas/>.

### Mantener tu fork al día

Antes de empezar algo nuevo, traé lo último:

```
git switch main
git pull upstream main
git push origin main
```

Si tu rama quedó atrás mientras esperaba revisión:

```
git switch mi-rama
git rebase upstream/main
git push --force-with-lease
```

## Aportar contenido

Todo el contenido curado a mano vive en `build/`, en archivos de texto. Se edita
ahí y un comando lo pasa a la app.

### Traducciones

- `build/es.json`: significados en español, `{"好": "bueno; bien"}`. El punto y
  coma separa acepciones y no se usa para otra cosa.
- `build/es_etymology.json`: pistas de etimología, `{"好": "Una mujer con su hijo."}`.

Seguí la [guía de traducción](docs/guia-de-traduccion.md) (español
latinoamericano, con preferencia rioplatense) y validá cada lote:

```
node build/check_translation.mjs
```

Para ver qué falta en una etapa, `python -I build/build_data.py --dump-band 5 …`
lista sus ítems y marca con `*` los que no tienen traducción. Después hay que
regenerar los datos con el comando del
[README](README.md#regenerar-los-datos).

### Frases, refranes y deseos

`build/frases.json` es una lista. Cada frase:

```json
{"h": "七上八下", "py": "qī shàng bā xià", "t": "c",
 "es": "estar hecho un manojo de nervios; inquieto",
 "lit": "siete arriba, ocho abajo",
 "nota": "Como un corazón que sube y baja sin parar…"}
```

`t` es el tipo: `c` chengyu, `r` refrán, `d` deseo. `lit` (traducción literal) y
`nota` (la historia) son opcionales. Todos los caracteres tienen que estar en la
lista del HSK, porque la app marca la frase como «ya la podés leer» cuando
aprendiste cada uno.

### Oraciones de ejemplo

`build/ejemplos.json` asocia cada ficha con una a tres oraciones, de la más
simple a la más avanzada:

```json
"我": [["我是学生。", "Wǒ shì xuésheng.", "Soy estudiante."],
       ["我觉得这个办法不错。", "Wǒ juéde zhège bànfǎ búcuò.", "Me parece que esta solución está bien."]]
```

Cada oración lleva los caracteres, el pinyin y la traducción. Conviene que la
primera use solo vocabulario del mismo nivel que la ficha.

Las frases y los ejemplos se validan y se pasan a la app con un solo comando:

```
node build/check_frases.mjs          # solo valida
node build/check_frases.mjs --write  # valida y genera app/frases.js
```

El control revisa que cada carácter esté en la lista y que cada sílaba del
pinyin sea una lectura conocida de su carácter. Subí al pull request tanto el
`.json` que editaste como el `app/frases.js` generado.

## Aportar código

- **Dónde está cada cosa**: [docs/arquitectura.md](docs/arquitectura.md) tiene el
  mapa de `app/app.js`, cómo se guardan los datos y recetas para sumar una
  medalla, un compañero, un juego o un ajuste.
- **Sin dependencias nuevas** salvo que sea imprescindible. No hay paso de
  compilación y queremos que siga así.
- **Tecnologías**: si tu cambio suma, saca o reemplaza una tecnología (una
  librería, un servicio, una herramienta), actualizá la tabla
  [«Tecnologías y por qué»](README.md#tecnologías-y-por-qué) del README con su
  justificación, y el diagrama [`docs/como-funciona.svg`](docs/como-funciona.svg)
  si cambia cómo se conectan las partes. Si cambia el camino de un aporte, también
  [`docs/como-colaborar.svg`](docs/como-colaborar.svg).
- **El README va en dos idiomas**: [README.md](README.md) (español, el principal) y
  [README.en.md](README.en.md) (inglés). Si cambiás uno, cambiá el otro. Los
  diagramas también: `docs/como-*.svg` en español y `docs/how-*.svg` en inglés.
  Las etiquetas de lenguajes de arriba se regeneran con `node build/badges.mjs`.
- **Comentarios y textos de la interfaz en español.** Los comentarios explican
  el porqué, no repiten el código.
- **Los números del juego** (XP, descansos, medallas, niveles de los compañeros)
  se definen una sola vez en `app/app.js`; la sección Reglas los lee de ahí. Si
  cambiás uno, Reglas se actualiza sola.
- **Lo chino se lee en chino**: nombres, festejos y logros van con `zhWord`
  (caracteres, pinyin y traducción) y `tr` (español o inglés según Ajustes).
- **Una pantalla**: aprender, repasar, los juegos y sus resúmenes no scrollean,
  ni en un celular de 320×568. Las pruebas lo verifican.
- **Movimiento con criterio**: los botones se hunden como un sello, lo ganado se
  estampa y lo demás entra corto. Todo respeta «reducir movimiento».
- **Si agregás algo, sumale su prueba** en `tests/e2e.mjs`. Si arreglás un error,
  la prueba que lo habría detectado.
- Al terminar, actualizá el [ROADMAP](ROADMAP.md): lo hecho pasa a «Hecho».

## Qué se revisa en un pull request

1. Que resuelva un problema concreto y lo explique en la descripción.
2. Que las pruebas pasen y que lo nuevo tenga la suya.
3. Que respete las reglas de diseño del ROADMAP.
4. Que se vea bien en celular y en notebook (probá al menos 390×844 y 1366×768).
5. Que no rompa el progreso de quien ya usa la app: las copias viejas tienen que
   seguir cargando. Si cambiás lo que se guarda, contalo en el pull request.
6. En contenido: que siga la guía de traducción y pase los controles.

## Privacidad y seguridad

- **No subas claves ni datos personales.** En `app/community-config.js` solo van
  la URL del proyecto y la clave *publicable* de Supabase. La clave
  `service_role` (o `secret`) no va nunca en el repositorio, ni en un issue.
- **No adjuntes tu copia de progreso** a un issue: alcanza con describir los pasos.
- **Si encontrás una falla de seguridad**, no abras un issue público: escribí a
  mauro@globalaize.com.
- La app no tiene analíticas ni rastreadores, y queremos que siga así.

## Licencia

Al enviar un aporte, aceptás publicarlo con la licencia del proyecto: el código
bajo [AGPL 3.0](LICENSE) y las traducciones, frases y ejemplos bajo
CC BY-SA 4.0. Los datos de terceros conservan la suya (ver el
[README](README.md#datos-de-terceros-y-licencias)).
