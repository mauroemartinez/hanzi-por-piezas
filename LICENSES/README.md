# Licencias de terceros

Los datos de `app/` derivan de estas fuentes y conservan sus licencias. Acá están
los textos completos que esas licencias piden acompañar.

| Dato | Fuente | Licencia | Texto |
|---|---|---|---|
| Trazos (`app/strokes/` y `app/strokes-traditional/`) | [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) `graphics.txt`, a partir de las fuentes Arphic PL KaitiM GB y UKai | Arphic Public License | [ARPHIC-PL.txt](ARPHIC-PL.txt) |
| Descomposición, etimología y glosas de piezas (en `app/data.js`) | Make Me a Hanzi `dictionary.txt` | LGPL 3 o posterior | [LGPL-3.0.txt](LGPL-3.0.txt), que se apoya en [GPL-3.0.txt](GPL-3.0.txt) |
| Aviso original de Make Me a Hanzi | — | — | [makemeahanzi-COPYING.txt](makemeahanzi-COPYING.txt) |
| Vocabulario, niveles HSK y frecuencia | [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) | MIT | [complete-hsk-vocabulary-MIT.txt](complete-hsk-vocabulary-MIT.txt) |
| Definiciones en inglés | [CC-CEDICT](https://cc-cedict.org/), a través de complete-hsk-vocabulary | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | — |
| Animación y práctica de trazos (se carga del CDN, no está en el repositorio) | [Hanzi Writer](https://hanziwriter.org/) | MIT | [hanzi-writer-MIT.txt](hanzi-writer-MIT.txt) |
| Sílabas de mandarín (MP3 originales servidos desde jsDelivr) | [audio-cmn](https://github.com/hugolpz/audio-cmn), voz de Chen Wang; edición y distribución de Hugo Lopez y Nicolas Vion | CC BY-SA | [Créditos del proyecto](https://github.com/hugolpz/audio-cmn#credits) |

Las definiciones en inglés de `app/data.js` se redistribuyen bajo CC BY-SA 4.0,
con atribución a CC-CEDICT. Las traducciones al español de `build/es.json` y
`build/es_etymology.json` derivan en parte de esas definiciones y de las pistas
de Make Me a Hanzi.
