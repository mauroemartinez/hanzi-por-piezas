# Guía de traducción · Hanzi por piezas

«Hanzi por piezas» es una página para aprender chino mandarín pensada para
hispanohablantes. Cada ficha muestra un hanzi (o una palabra), su pinyin y su
significado. Hoy están en español las etapas HSK 1 a 4; el resto sale en inglés
(fuente: CC-CEDICT y Make Me a Hanzi). Esta guía es la que se usó para
traducirlas y la que tiene que seguir cualquier traducción nueva.

**Cómo armar un lote:** `python -I build/build_data.py ... --dump-band 5 --no-write`
lista los ítems de la etapa 5 y marca con `*` las glosas y las pistas que faltan.
La referencia de estilo es `build/es.json` (las glosas ya traducidas): leé un buen
tramo antes de empezar y buscá ahí cada carácter que forma una palabra nueva, para
mantener la coherencia (好看 «lindo» sale de 好 y 看).

**Cómo validar:** con el lote en un TSV (hanzi, tipo, pinyin, inglés…) y la
traducción en un JSON `{hanzi: texto}`, corré
`node build/check_translation.mjs lote.tsv traduccion.json`. Tiene que terminar en
`OK`. Las glosas van a `build/es.json` y las pistas a `build/es_etymology.json`.

## A. Glosas (archivos `glosas-*.tsv`)

Cada fila: hanzi, tipo, pinyin de la lectura principal, acepciones en inglés
separadas por `|`, otras lecturas (`pinyin: acepciones`, separadas por `;;`) y
categorías gramaticales.

Escribí para cada fila UNA glosa en español:

1. Entre 1 y 4 acepciones separadas por `; ` (punto y coma y espacio). No se
   traduce todo: se eligen y condensan las acepciones más útiles para quien
   estudia ese nivel, empezando por el sentido central de la lectura principal.
2. **Nunca uses `;` para otra cosa**: la página corta la glosa en cada `;`.
   Dentro de un paréntesis usá comas o «o».
3. Minúscula inicial (salvo nombres propios), sin punto final. Verbos en
   infinitivo, adjetivos en masculino singular, sustantivos sin artículo.
4. Variantes de una misma acepción, con coma: `este, esta; esto`.
5. Lo gramatical va entre paréntesis, describiendo la función:
   `(partícula de acción completada)`, `(clasificador de libros)`,
   `(marca de plural para personas)`, `(sufijo interrogativo)`.
6. Si otra lectura tiene un sentido frecuente, se agrega con su pinyin delante:
   `干` → `hacer; trabajar; tronco; (gān) seco`;
   `得` → `(partícula que une el verbo con su complemento); (dé) obtener; (děi) tener que`.
7. Caracteres que casi no se usan solos: su sentido y, si ayuda, la palabra donde
   aparecen: `苹` → `manzana (en 苹果)`; `什` → `qué (en 什么); variado`.
8. Español latinoamericano neutro, con preferencia rioplatense cuando hay que
   elegir, igual que la referencia: auto, celular, computadora, manejar, lindo,
   acá, alquilar, boleto, papá, mamá. Evitá usos solo peninsulares (ordenador,
   móvil, coche, vale, zumo). «tú; vos» para la segunda persona.
9. «sb» / «sth» del inglés son «alguien» / «algo». Comillas: « ».
10. Corta: idealmente hasta 60 caracteres, nunca más de 90.
11. La fuente en inglés a veces trae acepciones raras, arcaicas o directamente
    equivocadas para el nivel. Usá tu conocimiento del chino: la glosa tiene que
    ser correcta para ese hanzi con ese pinyin y servirle a un principiante.
    Nombres propios: `北京` → `Pekín; Beijing`.

Ejemplos (de la referencia):

| hanzi | inglés | español |
|---|---|---|
| 白 | white, snowy, pure, bright, empty, blank, plain, clear | blanco; claro; en vano |
| 的 | of; ~'s (possessive particle) … | de (partícula posesiva); (une un atributo con el sustantivo) |
| 在 | to exist; to be (located) at; (action in progress) | estar en; en; (indica acción en curso) |
| 个 | (classifier …); individual | (clasificador general); individual |
| 找 | to try to find; to look for; to give change | buscar; dar el vuelto |
| 打 | to beat; to strike; to play (a game) … | golpear; jugar (un deporte); hacer (una llamada) |
| 请问 | Excuse me, may I ask...? | disculpe, ¿puedo preguntar…? |
| 好听 | pleasant to hear | lindo de escuchar; agradable al oído |

## B. Pistas de etimología (archivos `pistas-*.tsv`)

Cada fila: hanzi, tipo, pista en inglés, componente de significado, componente
de sonido, pinyin y significado del carácter (solo como contexto).

La página muestra la pista así:

- ideograma o pictograma: «**Ideograma.** Una mano 扌 que sostiene un arma 戈»
- pictofonético: «**Pictofonético.** Significado: 土 (tierra) · sonido: 才»

Escribí para cada fila la pista en español:

1. **Ideograma / pictograma / otro**: una frase breve que describe el dibujo o
   la composición. Traducción natural y fiel: no agregues explicaciones ni
   quites información. Mayúscula inicial, sin punto final.
   Los hanzi incrustados se conservan todos, cada uno pegado a la palabra que
   ilustra: `A hand 扌 holding a weapon 戈` → `Una mano 扌 que sostiene un arma 戈`.
   `compare X` → `comparar con X`. `Simplified form of 兒, a picture of a child; compare 人`
   → `Forma simplificada de 兒, el dibujo de un niño; comparar con 人`.
2. **Pictofonético**: la pista es el sentido que aporta el componente de
   significado («earth», «mouth», «speech»). Va en minúscula y breve: `tierra`,
   `boca`, `habla`. La misma pista en inglés tiene que dar siempre la misma
   traducción dentro del lote.
   Glosario fijo (otro lote usa el mismo, no lo cambies): mouth → boca;
   walk → caminar; water → agua; speech → habla; hand → mano; heart → corazón;
   thread → hilo; wood → madera; woman → mujer; earth → tierra; fire → fuego;
   plant → planta; money → dinero; roof → techo; knife → cuchillo;
   place → lugar; flesh → carne; tree → árbol; foot → pie; metal → metal;
   food → comida; strength → fuerza; silk → seda; bamboo → bambú;
   clothes → ropa; person → persona; head → cabeza; jade → jade; eye → ojo;
   sickness → enfermedad; sun → sol; ear → oreja; step → paso; mind → mente;
   day → día; see → ver; cloth → tela; child → niño; father → padre;
   ice → hielo; door → puerta; run → correr; words → palabras;
   stand → estar de pie; script → escritura; ox → buey; cart → carro;
   dart → dardo; rice → arroz; stone → piedra.
3. Acá el `;` sí se puede usar. Corregí erratas evidentes de la fuente
   («blanklets» = blankets).
4. Mismo español que en las glosas (punto 8 de la sección A).

Ejemplos:

| inglés | español |
|---|---|
| The sun | El sol |
| A crescent moon | Una luna creciente |
| A woman 女 with a son 子 | Una mujer 女 con un hijo 子 |
| A sprout growing in the ground, representing a budding talent | Un brote que crece del suelo y representa un talento que despunta |
| People 人 speaking 云 | Personas 人 que hablan 云 |
| Dividing 八 by a line 亅 | Dividir 八 con una línea 亅 |
| earth (pictofonético) | tierra |
| speech (pictofonético) | habla |

## Entrega

Un archivo JSON (UTF-8) con un objeto `{ "hanzi": "texto", … }`: exactamente
una clave por cada fila del lote, en el mismo orden, sin claves de más. Se
escribe con la herramienta Write en la ruta indicada y se valida con:

```
node check.mjs <lote.tsv> <salida.json>
```

El validador tiene que terminar con `OK` y sin errores. Sus avisos (posible
inglés sin traducir, glosa larga, hanzi que falta en una pista) se revisan uno
por uno: se corrige lo que esté mal y se deja lo que esté bien.
