# Roadmap

Ideas y trabajo pendiente de Hanzi por piezas. Si querés sumar algo, fijate primero
acá: puede que ya esté pensado. Para proponer algo nuevo, abrí un issue.

## Reglas de diseño

- **El estudio entra en una sola pantalla**, en el celu y en la compu: aprender,
  repasar y el resumen no scrollean. Solo scrollean las pantallas de listas y
  opciones (Lista, Ajustes, Reglas). Con la tarjeta completa, si una ficha no
  entra, scrollea la tarjeta, nunca la página.
- **El juego se calcula a partir de las fichas** (nivel, meta, racha, medallas):
  no se guarda nada aparte que pueda desincronizarse.
- **Estilo**: papel navy, acento celeste y rojo de sello chino; títulos condensados
  en mayúsculas (Barlow Condensed), texto en IBM Plex Sans, etiquetas en IBM Plex Mono.
- **Español latinoamericano**, con preferencia rioplatense (ver
  [la guía de traducción](docs/guia-de-traduccion.md)).

## Próximos pasos

- [x] Verificar «una sola pantalla» en compus con poco alto (1366×768, 1280×720).
- [x] Botón **Reportar un error** que escriba a mauro@globalaize.com, desde Ajustes
      y desde el detalle de cada ficha, con el carácter y el pinyin en el asunto.
- [ ] **Guardar partidas en la nube**: un proyecto de Supabase propio para la app,
      con sesión anónima (sin registrarse) y la opción de convertirla en cuenta.
      Una tabla de progreso con reglas de seguridad para que cada persona vea solo
      lo suyo. Ojo: el plan gratis pausa el proyecto tras una semana sin uso.
- [x] Plantillas de issue y de pull request, y una acción que corra
      `node tests/e2e.mjs` en cada pull request.

## Ideas

- [ ] **Carácter tradicional**: interruptor simplificado / tradicional, y que también
      se pueda aprender el tradicional (`data.js` ya trae la forma tradicional en `x.t`).
- [ ] **Oraciones de ejemplo**: 1 a 3 por ficha, de muy simple a avanzada.
- [ ] **Cuentos o historietas** cada cierta cantidad de caracteres aprendidos:
      unas 4/5 partes con lo que ya sabés y 1/5 nuevo, que se aprende por contexto
      con tooltips.
- [ ] **Chengyu y refranes**: una sección de frases hechas (成语, de cuatro caracteres)
      con su significado, la historia de origen y un ejemplo; aparecen cuando ya
      sabés sus caracteres. La lista ya trae 497 palabras de cuatro caracteres (142
      marcadas como frase hecha). Sumar refranes de cualquier largo (谚语, 俗语), como
      饭后百步走，活到九十九 «cien pasos después de comer y llegás a los noventa y
      nueve»; esos hay que curarlos aparte.
- [ ] **Más traducción**: HSK 5, 6, 7-9 y Extra siguen en inglés.
- [ ] **Mascota** y una onda todavía más china, sin perder la base del estilo.
- [ ] **Minijuegos**: armar el carácter con sus piezas, emparejar hanzi y significado.

## Hecho

- Orden por piezas: 13.141 ítems del HSK 3.0, cada uno después de lo que necesita.
- Trazos con cada pieza en su color, animación y práctica con pincel.
- Repaso espaciado FSRS-4.5 con cuatro notas, orden mezclado y deshacer.
- Español completo en HSK 1 a 4: 2.843 significados y 1.152 pistas de etimología.
- Juego: XP y niveles, meta diaria, racha con días de descanso, racha de aciertos,
  13 medallas y festejo al terminar.
- Favoritos con estrella y repasos de favoritos y de difíciles.
- Deslizar tarjetas, «Volver» al aprender y al repasar, tarjetas simples o completas.
- Pronunciación automática de cada ficha nueva.
- Sección Reglas con todo explicado.
- Búsqueda por pinyin con tonos en número (`hao3`).
- Copia del progreso como archivo y varias pestañas a la vez sin pisarse.
- Estilo Globalaize, tablero de dos columnas en la compu y barra de pestañas en el celu.
- Publicación en GitHub Pages con cada push y pruebas de punta a punta.
- Deshacer sincronizado sin alterar la fecha de FSRS, con contador diario y
  reinicio de rachas coherentes entre pestañas.
- Validación de copias y ajustes, aviso de almacenamiento lleno y favoritos que
  se actualizan al cerrar el detalle.
- Control automático del currículo, las traducciones generadas y los trazos.
