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
- **Qué se guarda y qué no**: se guardan las fichas, los favoritos, los días de
  estudio y los ajustes. El ranking es opcional y va aparte: guarda solo el alias
  y los puntos que cada persona decide publicar, y nunca se usa para reconstruir
  el progreso. Salir del ranking borra ese dato.
- **Estilo**: papel navy, acento celeste y rojo de sello chino; títulos condensados
  en mayúsculas (Barlow Condensed), texto en IBM Plex Sans, etiquetas en IBM Plex Mono.
- **Lo chino se lee en chino**: nombres, festejos y logros van en tres renglones:
  caracteres arriba, pinyin abajo y después la traducción, en español o inglés según
  el idioma elegido en Ajustes (`zhWord` y `tr` en `app/app.js`).
- **Español latinoamericano**, con preferencia rioplatense (ver
  [la guía de traducción](docs/guia-de-traduccion.md)).

## Próximos pasos

- [x] Verificar «una sola pantalla» en compus con poco alto (1366×768, 1280×720).
- [x] Botón **Reportar un error** que escriba a mauro@globalaize.com, desde Ajustes
      y desde el detalle de cada ficha, con el carácter y el pinyin en el asunto.
- [x] **Guardar partidas en la nube**: entrar con Google o con un código por mail
      (Ajustes → «Guardar tu progreso») y el progreso se sincroniza entre
      dispositivos, con «gana la ficha más nueva» en la app y en el servidor.
      Hoy invita a registrarse a quien empieza y a subir lo del navegador a quien
      ya estudió: entrar alcanza, la subida es automática. Código, SQL y pruebas listos; paso a paso en [supabase/README.md](supabase/README.md).
- [x] Proyecto de Supabase creado y conectado; `schema.sql` probado contra la base real.
- [x] Login con Google probado por el usuario. La ventana de Google muestra la
      dirección de la app (botón oficial de Google, sin pasar por Supabase).
- [ ] Mail de bienvenida: código listo (`supabase/functions/bienvenida`); falta
      Resend con un dominio verificado y publicar la función (paso 8 de la guía).
- [ ] Entrar por mail en producción: necesita un SMTP propio (paso 7 de la guía).
- [x] Plantillas de issue y de pull request, y una acción que corra
      `node tests/e2e.mjs` en cada pull request.

## Ideas

- **Tarjetas de Frases parejas**: en Frases y refranes, que todas las tarjetas de una
  fila tengan el mismo alto.

- **Contenido +18 (insultos y vocabulario adulto)**: una sección aparte que se desbloquea
  solo con cuenta. Ojo: entrar con Google no prueba la edad (Google no comparte una edad
  verificada; la fecha de nacimiento es un permiso extra, la declara la persona y obliga a
  verificar la app). Opción realista: cuenta + declaración de mayoría de edad + aviso, y
  apagado por defecto. Con un descargo visible: se enseña para entender el idioma, y el
  uso de lo aprendido queda a criterio y responsabilidad de quien lo aprende (sumarlo
  también a las condiciones en privacidad.html).

- **Ficha de un carácter sin scroll**: al abrir un carácter (detalle), aprovechar mejor
  el espacio para que entre en una pantalla, al menos en una laptop chica (1366×768).

- **Tradicional al lado en Lista**: en la lista de caracteres, la forma tradicional va al
  lado del carácter (no abajo), en el mismo gris de ahora y separada con «|».

- **Juego de a tres**: como Parejas, pero cada grupo une tres fichas (pronunciación,
  carácter y significado) y hay que tocar las tres para formarlo.

- **Cómo se pronuncia cada sonido**: una guía de cada inicial (consonante), cada final y
  los cuatro tonos, con audio y comparaciones, para aprender a pronunciar desde cero.
- **Mucha más gramática**: ampliar Gramática y sonidos con muchos más temas y ejemplos.
- **Los juegos mantienen la racha**: jugar (Parejas, Armar) cuenta como día estudiado.
  Hoy la práctica libre no cambia los repasos ni la racha; habría que cambiar ese texto
  y la regla en Reglas.
- **Caracteres coloreados por tono**: donde el texto es blanco, cada carácter (y su
  pinyin) toma el color de su tono, con la convención más difundida en diccionarios
  de chino (1 rojo, 2 verde, 3 azul, 4 violeta, neutro gris; confirmarla antes).
  Documentar la tabla color ↔ tono en Reglas y en la documentación.

- [ ] **Oraciones de ejemplo**: 1 a 3 por ficha, de muy simple a avanzada. Hay
      155 oraciones para 79 fichas muy usadas del HSK 1 en
      [`build/ejemplos.json`](build/ejemplos.json), que se ven en el detalle de la
      ficha. Falta cubrir el resto: es un buen lugar para colaborar.
- [ ] **Login**: convertir la sesión anónima en cuenta (mail o Google) para no
      perder el progreso al cambiar de dispositivo. Depende de «Guardar partidas
      en la nube».
- [ ] **Cuentos o historietas** cada cierta cantidad de caracteres aprendidos:
      unas 4/5 partes con lo que ya sabés y 1/5 nuevo, que se aprende por contexto
      con tooltips.
- [ ] **Más chengyu y refranes**: ya hay 74 frases (ver «Hecho»). Faltan un
      ejemplo de uso para cada una y sumar más: la lista trae 497 palabras de
      cuatro caracteres (142 marcadas como frase hecha).
- [ ] **Más traducción**: HSK 5, 6, 7-9 y Extra siguen en inglés.
- [ ] **Más compañeros**: después de 饼饼, otros platos (粽子, 馒头…) con sus cinco formas.
- [ ] Una onda todavía más china, sin perder la base del estilo.
- [ ] **Sin conexión, lo que falta**: las sílabas grabadas no suenan sin red.
- [ ] **Más juegos**: escuchar y elegir el carácter, reconocer el tono, ordenar una
      oración. Los dos primeros ya están (ver «Hecho»).
- [ ] **La app entera en inglés**: hoy el inglés cubre los significados y los
      festejos; botones, Reglas y Ajustes están solo en español.

## Hecho

- Reglas como índice: una sección debajo de la otra, se abre la que tocás, con el título en chino, pinyin y traducción.
- Fines de semana libres: un sábado o domingo sin estudiar no corta la racha (ni suma); el calendario los marca con 休 y lleva dibujitos (🔥 ❄️ 💤) y una leyenda corta con los descansos por usar.
- Desde el navegador del celular, Hoy sugiere instalarla como app (botón «Instalar» en Android, pasos en iPhone) con la guía [docs/instalar.md](docs/instalar.md).
- Barra de avance que sigue desde donde estaba al pasar de ficha (repaso, aprender y juegos).
- Ayuda al escribir de memoria: «Ver próximo trazo» (tecla H) muestra un instante el trazo que toca; cuenta como un error en la nota sugerida. El carácter ya no aparece mientras carga.
- Tabla de pinyin con todas las sílabas (inicial × final) y sus cuatro tonos grabados.
- Voz «Grabada» (Yue Tan, audio-cmn) para 7.446 palabras y caracteres; guía para sumar voces en [docs/voces.md](docs/voces.md).
- Aviso rojo con pregunta antes de reiniciar el progreso o borrar los datos de la nube.
- Frase del día más arriba en Hoy, sin repetirse hasta pasar por todas.
- Ajustes y Reglas con separaciones parejas.
- Orden por piezas: 13.141 ítems del HSK 3.0, cada uno después de lo que necesita.
- Trazos con cada pieza en su color, animación y práctica con pincel.
- Repaso espaciado FSRS-4.5 con cuatro notas, orden mezclado y deshacer.
- Español completo en HSK 1 a 4: 2.843 significados y 1.152 pistas de etimología.
- Juego: XP y niveles, meta diaria, racha con días de descanso, racha de aciertos,
  22 medallas y festejo al terminar. Botones de «sello» que se hunden al tocarlos.
- Favoritos con estrella y repasos de favoritos y de difíciles.
- Deslizar tarjetas, «Volver» al aprender y al repasar, tarjetas simples o completas.
- Pronunciación automática de cada ficha nueva.
- Sección Reglas con todo explicado.
- Frases y refranes: 35 chengyu, 24 refranes y 15 deseos con pinyin, significado,
  traducción literal e historia; se marcan como «ya la podés leer» cuando sabés
  sus caracteres, y hay una «Frase del día» en Hoy.
- Calendario de racha en Perfil: 火 los días estudiados y 冰 los que cubrió un
  día de descanso.
- Oraciones de ejemplo en el detalle de 79 fichas del HSK 1.
- Mascota 小饺 (Xiǎo Jiǎo), un dumpling que crece con tu nivel (masa, chiquito,
  dumpling, al vapor y dorado), tiene sueño si no estudiaste, se pone orgulloso
  cuando cumplís la meta y al tocarlo te habla en chino. Saluda en la portada,
  festeja cuando cambia de forma y Reglas explica cómo crece.
- Cuatro compañeros con nivel propio: 小饺 (dumpling), 小包 (bao), 圆圆 (tangyuan) y
  饼饼 (pastel de luna). Cuando uno llega a su última forma se suma el siguiente; en
  Perfil elegís con quién estudiar y solo crece ese. Los nombres van con los caracteres
  arriba y el pinyin abajo.
- Voz y velocidad de la pronunciación a elección en Ajustes (se guardan por dispositivo).
- Se puede instalar como app y abrir sin conexión (`app/sw.js`: con red siempre pide
  lo nuevo; sin red usa la última copia). En Ajustes se guardan todos los trazos, y
  Hanzi Writer va incluido en la app para animar y practicar sin red.
- Festejos y logros en chino, pinyin y traducción: resumen de sesión, medallas,
  meta del día y compañeros.
- Juegos de práctica libre: 配对 Parejas (carácter y significado) y 拼字 Armar
  (elegir las piezas de un carácter). No cambian las fichas ni la racha; guardan
  la mejor partida en el dispositivo.
- Documentación para colaborar: [CONTRIBUTING](CONTRIBUTING.md) con el paso a paso
  de un pull request y [docs/arquitectura.md](docs/arquitectura.md) con el mapa
  del código y recetas.
- Búsqueda por pinyin con tonos en número (`hao3`).
- Copia del progreso como archivo y varias pestañas a la vez sin pisarse.
- Estilo Globalaize, tablero de dos columnas en la compu y barra de pestañas en el celu.
- Publicación en GitHub Pages con cada push y pruebas de punta a punta.
- Deshacer sincronizado sin alterar la fecha de FSRS, con contador diario y
  reinicio de rachas coherentes entre pestañas.
- Validación de copias y ajustes, aviso de almacenamiento lleno y favoritos que
  se actualizan al cerrar el detalle.
- Control automático del currículo, las traducciones generadas y los trazos.
- Escritura simplificada o tradicional en estudio, detalle y Lista, con búsqueda
  por ambas formas, trazos propios y un solo progreso por ficha.
