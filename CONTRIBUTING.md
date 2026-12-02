# Cómo colaborar

¡Gracias por querer sumar! Hanzi por piezas es libre y gratis, y cualquier ayuda
sirve: traducciones, correcciones, ideas o código.

## Antes de empezar

- Mirá el [ROADMAP](ROADMAP.md): puede que tu idea ya esté pensada, y ahí están
  las reglas de diseño (por ejemplo, que el estudio entre en una sola pantalla).
- Para algo grande, abrí primero un issue y lo charlamos.
- ¿Encontraste un error en una traducción o en la app? Abrí un issue, o escribí a
  mauro@globalaize.com.

## Correr la app

```
python -I build/serve.py
```

y abrí <http://localhost:8765>. No hace falta instalar nada más: la app es HTML,
CSS y JavaScript sin dependencias.

## Pruebas

```
node tests/data.mjs
node tests/e2e.mjs
```

Necesita Node 22 o más nuevo, Python y Chrome o Edge (si no lo encuentra, indicá
la ruta con `BROWSER_PATH`). Abre la app en un navegador sin ventana y la usa como
una persona. Un pull request tiene que dejar todas las pruebas en verde, y si
agrega algo nuevo, conviene que sume su prueba.

El control de datos no necesita navegador ni red. Las pruebas de interfaz
incluyen celulares y notebooks, copias y sincronización entre pestañas. Podés
correr una sección con `node tests/e2e.mjs copias`. GitHub Actions corre ambas
pruebas y verifica que se pueda generar el Artifact en cada pull request.

## Traducciones

Las traducciones al español viven en `build/es.json` (significados) y
`build/es_etymology.json` (pistas de etimología). Seguí la
[guía de traducción](docs/guia-de-traduccion.md) y validá cada lote con
`node build/check_translation.mjs`. Las frases (`build/frases.json`) y las
oraciones de ejemplo (`build/ejemplos.json`) se validan y se pasan a la app con
`node build/check_frases.mjs --write`. Después regenerá los datos con el comando del
[README](README.md#regenerar-los-datos).

## Estilo del código

- Sin dependencias nuevas salvo que sea imprescindible.
- Comentarios y textos de la interfaz en español.
- Los números del juego (XP, descansos, medallas) se definen una sola vez en
  `app/app.js`; la sección Reglas los lee de ahí.

## Licencia

Al enviar un aporte, aceptás publicarlo con la licencia del proyecto: el código
bajo [AGPL 3.0](LICENSE) y las traducciones bajo CC BY-SA 4.0.
