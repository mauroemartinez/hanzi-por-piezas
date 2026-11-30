# Hanzi por piezas

Página para aprender chino mandarín en la que **ninguna palabra aparece antes que
sus caracteres, y ningún carácter antes que las piezas con las que se escribe**.
Dentro de cada nivel, la lista sigue el orden de frecuencia.

Autor: [github.com/mauroemartinez](https://github.com/mauroemartinez)

## Qué tiene

- **13.141 ítems en orden de estudio**: las palabras del HSK 3.0 (temario 2026,
  niveles 1 a 7-9), los 3.034 caracteres que usan y las 208 piezas (componentes)
  que se repiten en ellos. Una etapa final, «Extra», junta las palabras de listas
  HSK anteriores que el temario nuevo dejó afuera.
- **Trazos** de cada carácter: el glifo se dibuja con cada pieza en su color, se
  puede ver la animación del orden de escritura y practicar dibujando.
- **Repaso espaciado** con el algoritmo FSRS-4.5: cada ficha vuelve justo antes
  de que se olvide. Se puede repasar reconociendo o escribiendo de memoria.
- **Significados en inglés o en español**. El español cubre por ahora la etapa
  HSK 1 completa y todas las piezas (721 ítems); el resto se muestra en inglés.
- El progreso se guarda en el navegador. En la versión publicada como Artifact
  de claude.ai también se sincroniza con la cuenta de quien la usa.

## Cómo usarla

La carpeta `app/` es la página completa. Alcanza con abrir `app/index.html`, o
servirla:

```
python -m http.server 8765 --directory app
```

y abrir <http://localhost:8765>. Las tipografías y la biblioteca de animación de
trazos se cargan de internet; sin conexión la página funciona igual, sin
animación ni práctica de trazos.

## Cómo se arma el orden

`build/build_data.py` genera `app/data.js`, `app/es.js` y `app/strokes/`:

1. Toma las palabras de cada nivel HSK ordenadas por frecuencia.
2. Antes de cada palabra emite los caracteres que le faltan, y antes de cada
   carácter, sus piezas (según la descomposición de Make Me a Hanzi).
3. Una pieza que no es carácter HSK entra solo si se reutiliza en dos o más
   caracteres. Los caracteres de hasta tres trazos y los pictogramas simples
   (日, 月, 木…) se aprenden enteros.

`build/pieces.json` tiene las glosas curadas de las piezas y `build/es.json`,
las traducciones al español: para sumar más, se agregan entradas ahí y se vuelve
a generar.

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
python -I build/build_data.py --hsk sources/hsk/complete.min.json --dict sources/mmah-dict/dictionary.txt --graphics sources/mmah-graphics/graphics.txt --pieces build/pieces.json --es build/es.json --out app
```

`build/make_artifact.py` arma en `dist/` la versión que se publica como Artifact
(la misma página, con estilos y script incrustados).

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
| Repaso espaciado | [FSRS-4.5](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm) | — |

Antes de hacer público el repositorio conviene elegir una licencia para el
código propio y sumar los textos de las licencias de terceros (en particular la
Arphic Public License, que pide acompañar las copias de los trazos).
