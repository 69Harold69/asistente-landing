# asistente-landing — sitio de Yaruki

Sitio estático (HTML/CSS/JS, sin paso de build) para `yarukiapp.com`. Construido
según `asistente-ia-ops/docs/plan-landing-yaruki.md`. Incluye el teléfono 3D
con la coreografía de scroll (`assets/js/stage.js`), la demo de tema al
cargar con revelado circular (`theme-demo.js`) y los detalles de la ronda del
dueño: escritorio lado a lado, textos escalonados, titular palabra por
palabra, navegación con puntos y riel de avance, CTAs magnéticos, tilt y
contadores (ver "Detalles de la portada").

## Estructura

```
asistente-landing/
├── index.html              Home: hero + teléfono 3D, fases del recorrido, cierre, Centro de Privacidad
├── privacidad/index.html   Política de privacidad
├── terminos/index.html     Términos y condiciones
├── eliminar-cuenta/index.html  Cómo eliminar tu cuenta
├── organizar-tareas-con-ia/index.html  Guía (Article) para «ia para organizar tareas»
├── recordatorios-por-voz/index.html    Guía (Article) para «recordatorios por voz android»
├── 404.html                Página de error, servida por el handle_errors de Caddy
├── sitemap.xml             URLs canónicas con su lastmod (sin 404 ni la verificación de Google)
├── robots.txt              Permite todo y apunta al sitemap
├── google9633e8d6c904333e.html  Verificación de Search Console: NO borrar (Google la revisa periódicamente)
├── assets/
│   ├── css/
│   │   ├── tokens.css   Colores/tipografía/espaciado/tema (claro, oscuro, y el `data-theme` del toggle)
│   │   ├── fonts.css    @font-face de las legales, las guías y la 404 (los mismos recortes de assets/fuentes/)
│   │   ├── fuentes-portada.css  @font-face de la portada (recortes latinos de assets/fuentes/)
│   │   ├── base.css     Layout, grid con escenario sticky, componentes compartidos
│   │   ├── guias.css    Páginas-guía: resumen, pasos, ejemplos de chat en CSS, tabla comparativa, cierre con la insignia de Google Play
│   │   ├── phone.css    El teléfono 3D (marco, bisel, isla, canto en capas, espalda)
│   │   └── scenes.css   Contenido de cada escena dentro de la pantalla del teléfono
│   ├── js/
│   │   ├── config.js    BRAND_NAME (el enlace de Google Play vive en el `href` de las insignias)
│   │   ├── guias.js     Solo el toggle de tema de las páginas-guía (sin GSAP ni teléfono)
│   │   ├── theme.js     Toggle sol/luna (revelado circular con View Transitions, crossfade de respaldo)
│   │   ├── theme-demo.js  Demo de tema al cargar, una vez por visita, con la pista junto al toggle
│   │   ├── stage.js     Coreografía de scroll y modo de inspección `?escena=&cara=&angulo=`
│   │   ├── revelar.js   Aparición escalonada de los textos (atada al vuelo en escritorio)
│   │   ├── progreso.js  Pista "Desliza para descubrir"
│   │   ├── nav-recorrido.js  Navegación con puntos por sección (escritorio)
│   │   ├── magnetico.js CTAs magnéticos (escritorio, CTA activo)
│   │   ├── tilt.js      Inclinación del teléfono con el mouse (20° a los lados / 10° arriba-abajo por defecto, con inercia) y mirada de la mascota
│   │   ├── malla.js     Malla de fondo continua de la portada (un canvas fijo: onda en reposo + cursor)
│   │   ├── icons.js     SVG de los íconos de trazo (Elemento + navbar), compartidos entre escenas
│   │   ├── main.js      Punto de entrada (`<script type="module">`)
│   │   ├── scenes/      Un módulo por escena: splash, login, chat, elementos, habitos, logro, avisos, llamada, dashboard (+ contar.js)
│   │   └── vendor/      GSAP + ScrollTrigger + canvas-confetti vendorizados (ver licencias abajo)
│   ├── fonts/     .woff2 completos + un `OFL-<Familia>.txt` por familia (ninguna página los usa: son la fuente de los recortes)
│   ├── fuentes/   los mismos pesos recortados al rango latino + los mismos `OFL-*.txt` (todas las páginas)
│   └── img/       favicon.svg, favicon-32.png, apple-touch-icon.png y og-yaruki.png (ver "Íconos e imagen para compartir")
├── scripts/versionar.py    Cache busting (`?v=<hash>`), ver más abajo
├── scripts/pruebas/        Pruebas y revisión visual (Playwright, Lighthouse, validar); ver «Pruebas y revisión visual»
└── README.md
```

## Cache busting (`scripts/versionar.py`)

Los recursos propios (`assets/css/*.css`, `assets/js/**/*.js`) llevan `?v=<hash>`
en los `<link>`/`<script>` de todos los `.html` **y en los `import` entre módulos
JS** (los módulos ES también se cachean: versionar sólo `main.js` dejaba un
`chat.js` viejo con el `index.html` nuevo). El hash es del contenido de esos
archivos, no del commit, así que cambia sólo cuando cambia algo.

**Antes de cada publicación** (o después de resolver un merge que toque `assets/`):

```bash
python3 scripts/versionar.py          # reescribe las URLs; idempotente
python3 scripts/versionar.py --check  # no escribe; sale con 1 si hay URLs viejas
```

Y haz commit del resultado. Si dos ramas tocan `assets/`, el hash de cada una
choca al mergear: resuélvelo corriendo el script de nuevo. Los vendor
(`assets/js/vendor/`) también llevan versión en el HTML, pero sus propios
imports no se tocan; el confeti (`new URL(...)` en `logro.js`) se carga sin versión
porque ese archivo no cambia.

## Modo de inspección del teléfono (sólo desarrollo)

`index.html?escena=<id>&cara=<id>` — ninguno de los dos parámetros tiene UI
visible, son sólo para QA/capturas. **Con cualquiera de los dos presentes,
`stage.js` no arranca GSAP/ScrollTrigger en absoluto** — monta la escena
pedida una sola vez y fija la cara, estático, igual que en la etapa 2:
- `escena`: `splash` (por defecto) · `login` · `chat` · `elementos` ·
  `habitos` · `logro` · `avisos` · `llamada` · `dashboard` (ids de `assets/js/scenes/registro.js`).
- `cara`: `frente` (por defecto, 0°) · `canto` (80°, ver nota abajo) ·
  `espalda` (180°).
- `escenario` (solo con `escena=chat`): fuerza un escenario del pool del chat (`lista`, `evento`, `habito`, `nota`,
  `proyecto`, `pregunta`, `confirmar`, `dictado`) y lo arranca solo, repitiéndolo en bucle (con
  `prefers-reduced-motion`, su estado final estático). El pool elige al azar y las pruebas automáticas solo ven un
  escenario, así que esta es la forma de revisar cada uno a mano en los 10 combos.
- `angulo`: cualquier ángulo en grados (p. ej. `?angulo=120`), gana sobre
  `cara`. Sirve para revisar el canto en ángulos intermedios.

Ejemplo: `index.html?escena=habitos&cara=espalda`. **`canto` usa 80°, no 90°
exactos** — a 90° el frente y la espalda quedan perfectamente de filo (sin él
no se ve el bisel con profundidad real); 80° deja una pizca de perspectiva
visible, que es lo que pide el plan ("≈ 90°").

## Coreografía de scroll (`assets/js/stage.js`)

Sin parámetros de inspección, `inicializarCoreografia()` arma todo con GSAP +
ScrollTrigger y `gsap.matchMedia()` con 3 ramas:

- **Escritorio (≥1024px) con movimiento:** el teléfono cruza de una columna
  a la otra (escala 0.9 a mitad de vuelo) girando 360° en Y entre cada fase,
  y el texto de cada sección va en la columna libre; la escena cambia al 50%
  del progreso (de espaldas). Sin movimiento, el teléfono salta de columna
  apagado y reaparece cuando la columna nueva quedó libre de texto.
- **Móvil y tablet vertical (<1024px) con movimiento:** el mismo giro 360°, en el lugar, con el
  teléfono en la franja sticky de 44vh. En horizontal (alto ≤520px) el layout
  pasa a 2 columnas.
- **`prefers-reduced-motion: reduce`:** sin giros ni vuelo; cada fase cruza
  con un fundido discreto cuando su sección llega a la mitad del viewport.

**Tablet vertical (opción B, #61):** entre 768 y 1023 px y en vertical la rama móvil se compone aparte (fin de
`base.css`, `phone.css`): `--franja-alto` (44vh por defecto, 50vh en tablet) gobierna la altura de la franja, el
`padding-top` de cada sección (`franja + 2vh`) y, en `stage.js`, la zona de lectura (`mqTabletVertical`: usa el alto real
de la franja). Como franja y texto se mueven juntos, los tramos (`TRAMOS.movil`) no cambian. El teléfono llena la franja
(`(franja − 3.5rem) × 0.4615` de ancho), el hero va centrado y compacto (sin la pista «Desliza») para que titular y
teléfono compartan el primer pantallazo, y las secciones se centran en un bloque de 38rem. Tablet apaisada de 768–1023 px
sigue en la rama móvil de siempre.

**Lectura en móvil (#122, `movil-lectura.mjs`):** en móvil el texto de cada fase tiene que alcanzar a leerse antes de que el
teléfono empiece a girar hacia la fase siguiente. Cómo está resuelto, sin tocar la coreografía:
- *Duración por fase según su tarjeta.* El giro hacia la fase siguiente arranca cuando el borde superior de su sección llega
  al 92 % del alto visible (`TRAMOS.movil.ini`). Cada sección (menos el hero y el cierre) lleva debajo del último elemento
  `padding-bottom: max(5.5rem, 17 svh + 1.75rem)` (`base.css`, bloque «Ritmo de lectura»): con eso la última línea lleva a
  la vista, con 1.5rem de margen sobre el borde inferior, al menos el 25 % del alto visible de scroll antes del giro
  (1.5rem + (25 % − 8 %)). El espacio va DESPUÉS del bloque, así que se adapta solo a la altura real de cada tarjeta, y
  si la tarjeta no cabe entera bajo la franja el texto sube normal mientras el teléfono espera en su escena.
- *Imán de lectura (táctil ≤ 1023 px, sin «reducir movimiento»; `assets/js/iman.js`, bloque «Imán de lectura» de
  `base.css`, prueba `movil-iman.mjs`).* Reemplaza a la retención de la PR #123 (la tarjeta pegada bajo la franja con una
  animación ligada al scroll), que en el teléfono se sentía como un tropezón. Es `scroll-snap-type: y proximity` del
  navegador sobre `<html>`: un ancla invisible por fase (`.iman`, del alto de la tarjeta, con `scroll-margin-top` =
  franja + degradado + 4 px) hace que un gesto que termina cerca de la fase se detenga solo con la tarjeta pegada bajo la
  franja, dentro de la misma inercia (sin un segundo movimiento con JS); un gesto fuerte sigue de largo y puede parar
  varias fases después. Si la tarjeta es más alta que lo que queda de pantalla (chat, «Tu día»), el ancla cubre la
  pantalla y el scroll queda libre dentro de ella. El rango de proximidad de Chrome es 1/3 del alto de la pantalla:
  para que el imán atrape al llegar y nunca jale de regreso, al empezar un gesto (toque, rueda o tecla) en reposo sobre
  un ancla, esa ancla se desarma (`data-desarmado`) hasta que el scroll termina fuera de su rango. La rueda y las
  teclas avanzan a saltos que terminan cada uno por separado: con ellas se desarman todas las anclas cuyo rango contiene
  la posición (si no, la rueda se quedaba pegada en una fase), y atrapa la que se alcanza desde fuera.
  *Remate al soltar (segunda ronda, decisión de Harold: en el recorrido la página nunca se queda entre dos fases).* Si un
  gesto con el dedo termina lejos de toda ancla, entre la primera fase y el final de «Tu día», al terminar el scroll
  (`scrollend`; donde no existe, 180 ms sin scroll) `iman.js` jala con una animación propia de 800–1200 ms (seno de
  entrada y salida; tercera ronda: a 400–600 ms con cúbica el teléfono giraba demasiado rápido) a la fase más próxima en la dirección del gesto: la siguiente si bajaba, la anterior si subía (al
  final de su tarjeta si es alta). Nunca con el dedo en la pantalla ni durante la inercia; tocar, rueda o tecla lo
  cancelan, y el toque que lo detiene no lo reanuda al soltar si no arrastró. No jala dentro de la zona de lectura de
  chat y «Tu día», ni arriba de la primera fase ni abajo del final de «Tu día» (se sale libre), ni tras rueda, teclado,
  enlaces o el punto «Inicio». Mientras anima apaga el snap (`data-iman-jalando`) para que Chrome no ajuste cada paso, y
  el `scrollend` que provoca no dispara otro jalón. Un roce de menos de 24 px vuelve a la fase más cercana. El snap
  nativo de proximidad se queda como primera capa: cuando el gesto termina cerca de una fase, el navegador lo resuelve
  dentro de la misma inercia y el JS ya no tiene nada que hacer; el JS solo actúa cuando el navegador no ajustó. No hay imán en el
  hero, la parte final ni el pie (no tienen anclas), ni en escritorio, ni sin JS, ni en el teléfono en horizontal. Un
  hash a una fase cae en el mismo punto (`scroll-margin-top` de la sección). Las pruebas que miden con `scrollTo`
  apagan el imán en la página (`scroll-snap-type: none` en línea), porque Chrome también ajusta al ancla un
  `scrollTo` que cae cerca.
- *Compactación extra bajo 380 px.* A 360 px las tarjetas de Elementos y Avisos no cabían bajo la franja: la sección
  pasa de 14 a 10 px de margen lateral (un renglón menos por párrafo) y la separación bajo la píldora y el título baja
  8 → 4 y 14 → 10 px. La letra del párrafo no cambia (17 px).
- *Alto visible.* `--vh-pequeno` (`tokens.css`) es `1svh` (con respaldo `1vh`): la franja (44 / 50 svh), el `padding-top`
  y el `min-height` de las secciones, y `stage.js` (una sonda `.sonda-alto` de `100svh`, no `innerHeight`) usan el viewport
  PEQUEÑO, el de las barras de Chrome a la vista, que no cambia al esconderlas: el layout no salta y el cálculo de «cabe /
  no cabe» es el del peor caso. Un `resize` que solo cambia `innerHeight` (la barra) no vuelve a medir. El ancho del
  teléfono sigue siendo `clamp(120px, 18vh, 170px)`; solo se achica (`min`) si la franja no alcanzara a contenerlo.
  Escritorio no cambia (`innerHeight`).
- *Tarjetas compactas (solo ≤ 767 px).* Bloque «Tarjetas compactas» de `base.css`: interlineado del párrafo 1.65 → 1.5,
  separación entre párrafos 14 → 10 px, relleno de la tarjeta 16 → 12 px, separación bajo el título 24 → 14 px y píldora
  del kicker 0.3em 0.95em → 0.2em 0.8em; la letra (17 px) y el título no cambian.
- *Prueba.* `movil-lectura.mjs` recorre el scroll con el teléfono en 360×740, 390×844 y 407×904 (y cada uno 128 px más bajo:
  «con barras»), claro y oscuro, observa el arranque de cada giro por `yaruki:estado` y mide el bloque de cada fase. Con
  `YARUKI_RAIZ=` mide otra versión del sitio y con `--solo-medir` solo imprime la tabla. Límite: Playwright no emula las
  barras de Chrome que se esconden al hacer scroll; el alto «con barras» es otro viewport.

**Sincronía texto ↔ teléfono (`TRAMOS`):** cada sección mide al menos una
pantalla y cada vuelo termina ANTES de que su texto llegue al centro
(escritorio: `top 55%`→`top 5%`; móvil: `top 85%`→`top 25%`, y el primer
vuelo arranca recién cuando el teléfono se pega arriba). Así el teléfono ya
muestra la escena de la que habla el texto mientras se lee.
**Hero:** la mascota del Splash escala hasta tapar la pantalla entera
(`ESCALA_MASCOTA`, ≈9.5: con 6 quedaban dos franjas moradas y Login se fundía
sobre ellas) y cruza a Login. En escritorio, entre el scroll 0 y el 75% del
tramo previo al primer vuelo; en móvil/tablet la franja del teléfono entra
desde abajo del CTA, así que el tramo arranca recién cuando la franja terminó
de entrar en pantalla (#11: antes el círculo crecía con el teléfono todavía
cortado por el borde inferior del viewport) y termina antes del primer giro.
**Avisos (`#fase-avisos`, 2026-10-13):** la pestaña Notificaciones de la app (`scenes/avisos.js`, de `NotificacionesScreen.kt`), entre el logro y la llamada; en bucle baja un aviso del sistema y una fila se desliza a "Completar" y aparece el diálogo de confirmación. Por esta fase, la llamada pasó a la columna derecha (`.seccion--derecha`). **Hábitos → logro (`TRAMOS_LOGRO`):**
la sección mide 160vh: primero el detalle del hábito quieto, después un cruce de opacidad
de frente a "logro". **Cierre:** el Dashboard aterriza al centro de la página,
queda quieto mientras se lee el CTA y sube con la página cuando el sticky se
suelta (`#cta` mide 150vh en escritorio).

**Canto:** 12 capas con el contorno redondeado del marco, repartidas en Z
entre la espalda y el frente (`construirCanto`), visibles sólo cuando
|sen θ| > 0.025 (`fijarRotacion`). `will-change: transform` sólo durante un
vuelo.

**Contenido después del recorrido (`#como-funciona`, `#lo-que-viene`, `#preguntas`, `#quien-esta-detras`):** viven en `<main>`, pero **fuera** de
`.layout-con-stage` (que cierra justo después de `#cta`): ahí termina el sticky del escenario, el teléfono ya salió de
pantalla y `stage.js` no mide esas secciones (no están en `SECCIONES_ANCLA`, no tienen escena ni tramo; el teléfono se
queda en la última escena, `dashboard`, de frente). Son texto plano en el HTML, sin `revelar.js` ni animación de entrada,
y con `sin-js.css` no necesitan ajuste (no reservan alto de pantalla). `nav-recorrido.js` oculta los puntos
(`data-fuera`) cuando el recorrido ya quedó arriba de la mitad de la pantalla. Una sección nueva de este tipo se agrega
**después** del recorrido, nunca dentro de `.secciones`; `validar` (regla `portada`) lo exige para las existentes, y
`capturas.mjs`/`tactil.mjs` la visitan (lista `SECCIONES_FUERA_DEL_RECORRIDO` en `scripts/pruebas/lib/comun.mjs`) y exigen
que el teléfono ya no esté a la vista.

**Escenas (`assets/js/scenes/*.js`):** cada una expone `id`, `mount`,
`play`, `pause` y `reset` (plan 5.3); `stage.js` llama `play`/`pause` en cada
cambio de escena. Los tamaños de `scenes.css` están en `--dp` (1dp =
100cqw/360), con los dp/sp reales del código Compose de la app.

## Cuerpo 3D del teléfono (`assets/js/telefono3d.js`)

El marco, los vidrios, los botones y las cámaras son un modelo real en WebGL (geometría propia, sin archivos de terceros);
la pantalla sigue siendo HTML vivo, encima del canvas y con la misma cámara. Se eligió esto y no una secuencia de imágenes
prerenderizadas (la técnica con la que se suele imitar a Apple) porque la pantalla cambia sola, hay dos temas y el ángulo
depende del scroll Y del mouse: no hay una secuencia finita que lo cubra.

- **Sincronía:** un MutationObserver lee las variables que ya escriben `stage.js` y `tilt.js` y pinta en el mismo cuadro. No
  hay bucle propio: quieto, no cuesta nada.
- **Pose:** en reposo queda de tres cuartos, volteado hacia el texto (`POSE` en `stage.js`); el cursor suma hasta 11° a los
  lados y 8° arriba/abajo (`MAX_3D` en `tilt.js`). El grosor (10.5 % del ancho) vive en `GROSOR` y en `--phone-depth`.
- **Reflejos:** `assets/luz/estudio.bin` (24 KB) ya viene calculado; se regenera con `cd scripts/telefono3d &&
  YARUKI_GPU=1 npm run luz` si cambian las luces (`estudio.js`). Calcularlo en cada visita era lo más caro del arranque.
- **Móvil:** el cuerpo empieza a cargar con el primer toque o scroll, o 1.5 s después de `load`; reposa a 27°, se mece 9°
  con el scroll (`VAIVEN`) y usa una perspectiva proporcional a su tamaño (phone.css). Ojo: con `isMobile` de Playwright el
  texto de la pantalla inclinada sale pixelado; es del emulador, con `--force-device-scale-factor=3` sale nítido.
- **Pruebas:** el Chromium de `scripts/pruebas` va sin GPU y prueba el respaldo; con `YARUKI_GPU=1` prueba el cuerpo 3D.
  `cuerpo3d.mjs` siempre usa la GPU: contexto perdido (a media carga o ya montado), restauración, ahorro de datos y
  «reducir movimiento» (en móvil el teléfono conserva su pose, no voltea).
- **Respaldo:** se descarga después de `load`. Sin WebGL 2 o sin GPU, con ahorro de datos, si falla la carga o se pierde el contexto,
  queda el teléfono de CSS (sin `data-cuerpo`), de frente y con la inclinación de 20°/10°.

## SEO técnico

- **`sitemap.xml`:** las 4 páginas públicas con URL absoluta y barra final, igual
  que los enlaces del sitio. `lastmod` es la fecha del último cambio de contenido
  visible de cada página: actualízala a mano cuando cambie el texto, no por
  ajustes de `<head>`. Un enlace nuevo en el texto visible (por ejemplo, en el pie) cuenta como
  cambio de contenido: Google considera significativo un cambio en «el contenido principal, los
  datos estructurados o los enlaces de la página», no en la fecha de copyright
  ([Build a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)),
  y `validar` lo exige. Antes de abrir una PR que toque el texto de una
  página, compara con la fecha del último commit de cada una:

  ```bash
  for p in index.html privacidad/index.html terminos/index.html eliminar-cuenta/index.html; do
    printf '%s  %s\n' "$(git log -1 --format=%ad --date=short -- "$p")" "$p"
  done
  grep -n lastmod sitemap.xml
  ```

  Si una página tiene un commit de contenido posterior a su `lastmod`, se
  actualiza en la misma PR (el `/` se quedó en 2026-10-29 con dos cambios de
  texto encima; se corrigió en #11).
- **`TERMINOS_VERSION` (backend) y las páginas legales:** en `asistente-backend`, `TERMINOS_VERSION`
  (`config/legal.php`) es un solo valor que versiona **juntos** los Términos y la Política de
  privacidad: si difiere de la que aceptó una cuenta, `/auth/me` responde `terminos_pendientes: true`
  y el backend contesta 403 a `/conversacion/*` hasta que la persona acepte otra vez. Por eso
  **cambiar el texto o la fecha «Vigente desde» de `/privacidad/` o `/terminos/` en esta landing no la sube**
  (cambios aclaratorios, como el de los registros de visitas del sitio, no lo justifican). Subirla
  es una decisión de Harold al publicar, no un efecto automático de este repo.
- **`robots.txt`:** permite todo y declara el sitemap.
- **Open Graph y Twitter/X** en las 4 páginas públicas (`index.html`, privacidad,
  términos y eliminar cuenta), con la misma imagen `og-yaruki.png` 1200×630. La
  página 404 lleva `noindex` a propósito.
- **JSON-LD** (`type="application/ld+json"`, un bloque de datos que la CSP `script-src 'self'` no ejecuta ni bloquea),
  revisado el 2026-11-10 contra la documentación de Google (software-app, breadcrumb, organization) y schema.org:
  - **Portada:** un `@graph` con `WebSite`, `WebPage`, `Person` (el autor/publicador, `#autor`) y `SoftwareApplication`,
    enlazados por `@id` (`publisher`, `author`, `isPartOf`, `about`).
  - **Nombre en `Person`:** `Harold de Jesús García Ramírez`, exactamente como ya lo publican la política de privacidad,
    los Términos y el pie del sitio (`validar` exige que cualquier nombre de `Person` aparezca en el texto visible).
  - **Páginas legales:** `WebPage` + `BreadcrumbList` (Yaruki > página; el último elemento omite `item`, como permite Google).
  - `offers` con `price: "0"` y `isAccessibleForFree: true`: es veraz (los Términos dicen «Hoy no cobramos nada» y la
    portada habla del plan gratuito). No se inventa precio de premium.
  - `applicationCategory` es `BusinessApplication`, el valor más cercano a productividad en la lista que acepta Google;
    `applicationSubCategory` dice "Productividad".
  - **Prohibido** `aggregateRating`, `review` y `downloadUrl` (no existen todavía). Google exige `aggregateRating` o `review`
    para la ficha enriquecida de app, así que esa ficha no saldrá hasta que haya reseñas reales; el bloque sigue
    describiendo la app. Cuando haya ficha en Google Play, se agregan `downloadUrl` y las calificaciones reales.
  - **`FAQPage` de la portada** (`#preguntas`, `@id` `…/#preguntas`): las 7 preguntas de los `<details>` visibles, con el
    texto de la respuesta idéntico al visible (`faq-visible`) y en el mismo orden (`portada`). Se agrega aunque Google
    retiró el resultado enriquecido de FAQ el 7 de mayo de 2026: el tipo sigue siendo válido y ayuda a entender la página.
    Al editar una respuesta se cambia en los dos lugares (el HTML y el JSON-LD); `validar` falla si difieren.
  - **Validación:** `validar` (estructura mínima por tipo, referencias `@id` resueltas, prohibidas) y
    `scripts/pruebas/test_jsonld.py` (defectos sembrados). No existe un validador offline mantenido y de licencia limpia
    (`structured-data-testing-tool` no se actualiza desde 2022), así que además pega la URL publicada, o el bloque, en el
    [Rich Results Test](https://search.google.com/test/rich-results) y en el [validador de schema.org](https://validator.schema.org/).
  - **Páginas-guía (`Article`):** un `@graph` con `Article`, `WebPage`, `BreadcrumbList` y, si hay preguntas visibles,
    `FAQPage`. Se usa `Article` (y no solo `WebPage`) porque son guías con autor y fechas, que es el caso para el que Google
    documenta ese marcado (ninguna propiedad es obligatoria; recomienda `author`, `datePublished`, `dateModified`, `headline`
    e `image`). `author`/`publisher`/`isPartOf`/`about` referencian por `@id` los nodos `#autor`, `#sitio` y `#app` de la
    portada (`validar` los resuelve contra la portada). No se usa `HowTo`: los pasos van en el texto. Reglas de `validar`
    para toda página con `Article` (regla `guias`): `title` ≤ 60, description ≤ 155, `headline` ≤ 110, autor y `<time datetime>`
    visibles e iguales a `datePublished`/`dateModified`, y enlazada desde la portada (sin páginas huérfanas). Regla
    `faq-visible` (cualquier página): cada pregunta y respuesta del `FAQPage` debe aparecer idéntica en el texto visible.
    Defectos sembrados: `scripts/pruebas/test_guias.py`. Una guía nueva se agrega a `sitemap.xml` y al bloque «Guías» del pie
    de la portada; si no, `validar` falla.
- **`hreflang`: no se usa.** Google lo define para sitios con varias versiones de idioma o región; esta landing tiene una
  sola (es-MX), y `<html lang="es-MX">`, `og:locale` `es_MX` e `inLanguage` ya lo declaran. Se agrega solo si aparece otra versión.
- **`theme-color`** claro y oscuro y `og:image:alt`/`twitter:image:alt` en las 4 páginas públicas (`validar` los exige).
- **Páginas legales:** cada una tiene su `<title>`, meta description y `<link rel="canonical">`.

## BRAND_NAME y el enlace de Google Play

`assets/js/config.js` tiene una sola constante:
- `BRAND_NAME = "Yaruki"` — el HTML de cada página sigue escribiendo "Yaruki"
  literal en el texto visible (título, wordmark, copy); la constante es para
  lo que genera JS, no reemplaza al texto estático.

Desde el 2026-11-24 (#132) Yaruki está en producción en Google Play: ya no hay beta cerrada, grupo de testers ni
invitación. El enlace **no es una constante de JS**: es el `href` de las insignias `[data-cta-play]` (`#hero` y `#cta`
de `index.html`, y el cierre `#descargar` de las dos guías), escrito a mano, activo y sin chip «Próximamente»:
`https://play.google.com/store/apps/details?id=dev.hjgr.yaruki`. El mismo valor es `installUrl` del JSON-LD
`SoftwareApplication` (no `downloadUrl`, que es para la descarga directa del binario). Para cambiarlo, edita el `href` en
todos los lugares (`git grep dev.hjgr.yaruki`); `node scripts/pruebas/sin-js.mjs` y `scripts/pruebas/test_lanzamiento.py`
comprueban que sean enlaces navegables a esa URL. `main.js` ya no toca esos enlaces. El botón de App Store sigue
deshabilitado con el chip «Próximamente».

### Insignia de Google Play

- **Archivo:** `assets/img/google-play-descargar-es-419.png` (646 × 250 px, PNG con transparencia), la insignia oficial
  «Descargar en Google Play» en español de Latinoamérica (es-419), sin retocar. sha256
  `777c1400d580bcc8dc39539c6958874840f5896aca22a5da0abf824518824fab`.
- **Origen:** `https://play.google.com/intl/en_us/badges/static/images/badges/es-419_badge_web_generic.png` (alojada por
  Google en la página de insignias, que redirige al Partner Marketing Hub). No hay SVG público para es-419 (el `.svg`
  de esa ruta da 404). Bajada el 2026-11-24.
- **Reglas de Google aplicadas** (Partner Marketing Hub,
  `https://partnermarketinghub.withgoogle.com/brands/google-play/google-play/lockups-icons-badges/#badges`):
  «The badge height must be a minimum of 28px.» (aquí se ve de ~47,5 px); «Always be sure to leave enough clear space
  around the badge. To determine the minimum amount of clear space, use one-quarter of the height of the badge.»
  (≈ 12 px: lo dan los huecos de `.cta-row` y los márgenes); «use the localized badge version that aligns with the
  language» (es-419); «Don't change the badge color.» y «Don't remove or rearrange badge elements, or otherwise adjust
  the badge in any way.» (se muestra con `<img>`, sin recolorear, sin recortar píxeles visibles ni cambiar
  proporciones; el margen transparente del PNG, 29 px arriba y abajo, se absorbe con un `margin-block` negativo para que
  el área táctil y el foco abracen la parte visible); «Use only solid backgrounds or simple background images that
  create enough contrast with the badge.» (fondo liso claro u oscuro de la página; la insignia es negra con borde y no
  se invierte en el tema oscuro).
- **Atribución legal** en el pie de las páginas con la insignia: «Google Play y el logotipo de Google Play son marcas
  comerciales de Google LLC.» La redacción la dio el dueño; el generador oficial
  (`partnermarketinghub.withgoogle.com/tools/legal-line-generator/`) pide cuenta aprobada y no se pudo consultar.
  Si Google exige otra, cámbiala en el pie de `index.html` y de las dos guías (`.pie-marcas`).
- **Nombre accesible:** el `alt` es «Descargar en Google Play», el texto que se ve en la insignia (WCAG 2.5.3); el enlace
  no lleva `aria-label`.
- Tamaño en CSS: `.play-badge` mide `10rem` de ancho (160 px; 47,5 px de insignia visible, ≥ 44 px táctiles).

**Sin JavaScript** (`sin-js.mjs`): el contenido y los enlaces están en el HTML.
Lo decorativo que solo vive con JS (el teléfono, que `stage.js` llena y
coloca; el toggle de tema; la pista «Desliza para descubrir») se oculta con
`assets/css/sin-js.css`, que `index.html` carga dentro de `<noscript>` (con JS
no se descarga) y que también quita las alturas de pantalla completa de las
secciones. Los textos nunca los oculta el CSS: `revelar.js` pone la opacidad 0
solo cuando corre.

Si el nombre cambia, además de `config.js` es un buscar-y-reemplazar de
"Yaruki" en el HTML de las 4 páginas (y del lema "las ganas de hacerlo").

## Toggle de tema (`assets/js/theme.js`)

Sol/luna en el header. Sin tocar nada, el sitio sigue `prefers-color-scheme`
(ver `tokens.css`, bloque `@media`). Tocar el botón fija un `data-theme`
explícito en `<html>` (`:root[data-theme="dark"]`/`["light"]`, mayor
especificidad que el `@media`, por eso gana) y lo recuerda en `localStorage`
(`yaruki-theme`), envuelto en try/catch — sin storage disponible, el toggle
sigue funcionando para esa carga, sólo no sobrevive a un refresh. El cambio
usa el mismo revelado circular desde el botón que la demo de tema al cargar
(`theme-demo.js`: una vez por visita, nunca con reduced-motion, se cancela
al primer clic en el toggle).

## Detalles de la portada

- **Textos (`revelar.js`):** cada bloque entra escalonado, subiendo 24 px.
  En escritorio el texto sigue la misma posición suavizada que el teléfono:
  la sección nueva entra en el último 40% del giro (el teléfono ya dejó su
  columna) y la anterior se va en el primer 35% (antes de que llegue). Por
  eso nunca se enciman, tampoco con saltos. En móvil, entrada al 84% del
  viewport.
- **Titular del hero:** palabra por palabra en CSS (`base.css`), sin JS ni CLS. Su `max-width` va en `em`
  (7.877em = 13ch de Baloo 2 ExtraBold), no en `ch`: el `ch` es el avance del «0» de la fuente que esté
  pintando y con el respaldo el titular cambiaba de renglones al llegar Baloo 2 (#53). `cls.mjs` lo vigila
  también en 820, 1024 y 1440 px con las fuentes 1.5 s tarde.
- **Sin barra de progreso superior (#60):** se quitó la línea de 3 px (en móvil
  era un trazo suelto sobre el teléfono y medía la página entera, no el
  recorrido). Bajo 1024 px no hay indicador: el teléfono y el scroll orientan.
- **Navegación con puntos (`nav-recorrido.js`):** `nav` con `aria-label`,
  `aria-current="location"` y salto a la posición en la que cada sección
  queda en lectura. Un riel de 2 px une los puntos y su relleno (`--avance`
  por CSSOM) llega a cada punto justo cuando su sección pasa a leerse: 0 en el
  hero, 100 % en «Tu día». El primer punto es «Inicio» (`#hero`): lleva al tope
  de la página (scrollY 0, no al borde del hero), deja el foco en el hero y la
  URL sin hash; sin JS es un ancla común a `#hero`. Los puntos ya recorridos (`data-pasado`) toman
  el acento. Decorativo (sin texto ni rol); se va con los puntos
  (`data-fuera`); sin JS queda el conector tenue.
- **Mascota del header:** respira y se infla con el hover o el foco de teclado de la insignia de Google Play. Con reduced-motion, sin escala.
- **Malla de fondo continua (`malla.js`, #98; nació en el hero con el #26):** UN solo
  `<canvas class="malla-fondo">`, fijo (`position: fixed`, `z-index: -1`, alto `100lvh`), creado por el
  módulo como primer hijo de `<body>` y visible en toda la portada donde el fondo es el mismo: el
  `background` de `<body>` se propaga al lienzo, así que las secciones sin fondo propio la dejan ver y lo
  que sí pinta fondo (tarjetas, la franja del teléfono en móvil y el pie) la tapa. Decorativo
  (`aria-hidden`, `pointer-events: none`). **Solo en la portada:** las páginas legales y las guías no la
  montan. Dos movimientos, a la manera de la referencia (Notion «Ideas para V2»):
  1. **Onda en reposo:** cada punto flota hasta ±15 px (9 px + 6 px, senos y cosenos según su posición y
     el tiempo, ~9 s por ciclo), así que está viva aunque no muevas el mouse.
  2. **Cursor:** cuadrícula de 128 px, radio 300 px, empuje `38 px × (1 − d/r)²`, líneas de 1.1 px, puntos de
     1.35 px (+3 px); del color del borde de tarjeta al acento, con inercia (la malla vuelve sola al salir).
  **Colores:** salen de los tokens (`--color-accent` en reposo y encendido, con las opacidades `--malla-*` de
  `tokens.css`: la malla «referencia», igual en claro y oscuro). **Se dibujan opacos**, ya mezclados con
  `--color-bg` (detrás del canvas solo hay ese color liso): dos trazos que se cruzan no apilan opacidad y el
  peor píxel posible es el del nivel más encendido, así que el contraste se garantiza por construcción. Cada
  nivel funde dos capas (la de reposo se apaga y la del acento se enciende); mezclar colores y opacidades por
  separado dejaba un valle de contraste a medio camino. La malla encendida (0.30 / 0.56) no cabe
  debajo del texto sin ayuda: el contraste lo da el vidrio y, donde hizo falta, el color del texto. La malla se dibuja **detrás de todo,
  sin huecos bajo el texto** (#100; antes había un hueco de 5 px bajo el texto en acento): el contraste del texto en
  acento sobre las líneas más tenues queda en el límite de AA (ver «Vidrio» abajo, donde sí está medido).
  **Intensidad:** es `opacity` del canvas (la compone la GPU, cero costo por cuadro). `--malla-intensidad` vale 1;
  mientras una fase del teléfono (`.secciones > section[id^="fase-"]`) cruza el centro de la pantalla, malla.js pone
  `data-malla-recorrido` en `<html>` y pasa a `--malla-recorrido` (`tokens.css`, hoy **1**: sin atenuado, decisión de Harold; el mecanismo
  sigue por si se quisiera atenuar), con 700 ms de transición. API:
  `fijarIntensidadRecorrido(0..1)` / `intensidadRecorrido()` exportadas de `malla.js`. **Rendimiento:** un solo
  `requestAnimationFrame` (las pruebas cuentan sus cuadros con `canvas.cuadrosAnimados`), sin asignaciones por cuadro (arreglos tipados reutilizados), un
  `beginPath` por nivel de opacidad, **30 fps en reposo y en táctil, 60 fps solo mientras el cursor se mueve**; DPR
  ≤ 2 y ≤ 8 Mpx de canvas; cero cuadros con la pestaña oculta y con `<main>` fuera de pantalla (el pie opaco lo
  cubre todo; `IntersectionObserver`). La malla queda **fija** respecto al viewport (sin parallax con el scroll: lo
  más barato; no repinta la página al hacer scroll). **Movimiento reducido:** con `prefers-reduced-motion` se
  dibuja una vez, estática (un instante fijo de la onda) y sin reaccionar; el cambio en vivo se atiende.
  **Táctil** (sin `hover`/puntero fino): ondula a 30 fps pero **no reacciona** al dedo. **Defecto: «normal»**
  (canvas a DPR ≤ 2; decisión de Harold con su teléfono real, DPR 3: «normal» 59 fps de pantalla y más nítida,
  «ligera» 61 fps sin mejora). Para comparar hay cuatro variantes, elegibles con
  `?malla-movil=normal|ligera|pausa-scroll|ligera-pausa` (ligera: canvas a DPR 1; pausa-scroll: no dibuja mientras el
  dedo hace scroll y vuelve 180 ms después; ligera-pausa: las dos); elegir una a mano desactiva la degradación
  automática. `?malla=apagada` quita el canvas y el bucle (la página sola).
  **Degradación automática** (táctil y escritorio, sin parámetros): cada cuadro mide su costo de HILO PRINCIPAL
  completo (del callback de rAF a la primera tarea posterior, vía `MessageChannel`; medir solo el JS de `dibujar`
  engaña: el canvas 2D rasteriza después y el JS tarda ~0.4 ms cuando el cuadro cuesta ~14). Costo de la malla =
  mediana de los cuadros con dibujo − mediana de los cuadros sin dibujo. Si pasa de 8 ms sostenidos (mediana de
  ≥ 30 dibujos), baja un nivel: **1** = 20 fps y canvas a DPR 1 (el respaldo «ligera»); **2** = 15 fps y cuadrícula de
  192 px (la mitad de puntos). Cada 30 s prueba volver al nivel anterior (el plazo se duplica, hasta 240 s, si la prueba
  falla). La onda dura ~9 s por ciclo, así que 15 fps no se ve congelada. No consulta la GPU ni guarda nada.
  `?malla-forzar=software` fija el nivel 2 y `?malla-forzar=normal` lo desactiva (pruebas).
  **Diagnóstico en un teléfono real:** `?malla-diagnostico=1` muestra un panel plegable que no se puede malinterpretar:
  «Pantalla» (cuadros que pinta el navegador, medidos con rAF) con el máximo visto (la tasa del teléfono: 60/120 Hz;
  si sale ~30, el ahorro de batería de Android la está limitando); «En reposo» (últimos 5 s sin tocar) y «Durante el
  scroll» (último gesto: fps promedio, mínimo por 250 ms, peor cuadro); «Malla: N dibujos/s (tope)» (el bucle de la
  malla, que NO es la pantalla); «Costo de la malla por dibujo p50 / p95»; nivel de degradación y motivo; cuadros y
  tareas largas. «Copiar resultados» deja un texto plano (variante, navegador, DPR, canvas, aceleración con
  `WEBGL_debug_renderer_info`, ahorro de movimiento) y hay enlaces a «apagada» y las cuatro variantes. Sin el parámetro
  `malla-diagnostico.js` ni se descarga. `node scripts/pruebas/medir-malla.mjs` reproduce la tabla de costos emulada
  (hilo principal por segundo en reposo y en scroll, fps de scroll, tareas largas; medianas de N corridas). Para servir
  una rama a un teléfono en la misma Wi-Fi: `node scripts/pruebas/lib/servidor.mjs --host 0.0.0.0`.
  Un `MutationObserver`
  sobre `data-theme` y el cambio de `prefers-color-scheme` redibujan en el mismo microtask (y otra vez a los
  700 ms, por si el respaldo sin View Transitions aún estaba fundiendo los tokens). Arranca tras `load` +
  `requestIdleCallback` (el LCP es el titular). Sin JS no existe el canvas y la página queda igual.
  `scripts/pruebas/malla.mjs` mide todo lo anterior, incluido el contraste en píxeles renderizados de todos los
  bloques de texto de la portada (peor píxel con el cursor real barriendo cada uno).
- **Inclinación y mirada (`tilt.js`, `scenes.css`, `phone.css`, #27, #99):**
  - **Inclinación («te voltea a ver»):** el teléfono gira hacia el cursor hasta **20° a los lados y 10°
    arriba/abajo** (decisión de Harold tras compararlo con 15°/8° y 25°/12°), con peso: resortes amortiguados
    por tiempo (0.28 s al seguir, sin GSAP, un solo rAF que se detiene cuando todo llegó a su objetivo).
    **Vuelve despacio al centro** (1.1 s) al salir el cursor de la ventana o si no se mueve en 4 s. Durante
    cada giro/vuelo se apaga rápido (0.18 s) y retoma desde 0 al aterrizar, sin saltos. Va por
    `--tilt-x/--tilt-y/--tilt-p/--tilt-dx` en `.phone-tilt` (solo `transform`, compuesto; el giro de `.phone`
    y el vuelo de `.escenario-3d` están en otros envoltorios).
  - **Por qué antes casi no se notaba a los lados (revisión de Harold, #99):** la perspectiva era de 1600 px y
    el trapecio de `rotateY` es proporcional a ancho·sen(θ)/perspectiva; el teléfono es angosto (296 px contra
    641 de alto), así que a 8° los bordes izquierdo y derecho sólo diferían 16 px, mientras 6° arriba/abajo
    (que actúan sobre el lado largo) cambiaban el ancho un 4 % contra un 2.6 %: se leía más el vertical.
    Además el lado izquierdo se normalizaba por toda la distancia al borde de la ventana (~1000 px en el
    hero): con el cursor sobre el titular la inclinación era de 2–3°. Nada anulaba el `rotateY` (la cadena
    `.escenario-3d` → `.phone-tilt` → `.phone` conserva el 3D; los orígenes coinciden al centro).
  - **Arreglo:** perspectiva **efectiva de 900 px** para la inclinación sin tocar la del giro de 360°: la
    inclinación suma `perspective(--tilt-p)` a su transform (las perspectivas se suman en 1/d:
    1/1600 + 1/2057 = 1/900) y esa fuerza sigue un resorte que vale 0 en reposo y durante los giros, así el
    vuelo se ve igual y no hay salto al aterrizar. El recorrido lateral llega al máximo a un 34 % del ancho
    de la ventana (o antes si el borde está más cerca); arriba/abajo, cada lado por su distancia al borde.
    Un desplazamiento lateral leve (hasta 10 px) acompaña el giro. Medidas (1440×900, hero y fases, cursor en
    el borde): 8°/6° de antes → 16 px laterales contra 12 px verticales; 20°/10° → 72 / 36 px.
  - **Dónde aplica:** `min-width: 1024px` + `hover: hover` + `pointer: fine` + sin reduced-motion. La
    tablet con mouse (768–1023 px) **no** inclina: el teléfono ahí está en la franja del recorrido de una
    columna y la perspectiva lo acercaría al texto vecino.
  - **Mirada de la mascota:** la mascota de la app es un círculo liso, sin rasgos (`ic_launcher_foreground.xml`):
    **no hay pupila ni ojo**. «Mirar» es que **el círculo completo** se corre hacia el cursor (Splash
    `.ps-splash .ps-dot`, hasta 16 dp = 1/6 de su diámetro; espalda `.phone-mascota-halo`, hasta 16 % de su
    tamaño) y vuelve exacto a su centro en reposo, más **un brillo suave del lado del cursor**: un halo
    (`box-shadow` afuera del círculo, desplazado hacia el cursor; en el Splash en `--color-on-accent`, en la
    espalda en `--color-accent`), con opacidad proporcional a `--mira-r` (0 sin mirada, sin JS, en táctil y
    con reduced-motion). Es un realce propio de la landing, la app no lo tiene. Se aplica con la propiedad
    `translate`, que se compone con el `transform` de la coreografía y con la respiración sin pisarlos. Se
    apaga —y vuelve suave al centro— durante los giros, mientras la mascota del hero crece con el scroll
    (`mascota > 1.02`) y al salir el cursor.
  - **Líneas finas en los bordes de la caja (#99):** el círculo se mueve a posiciones subpíxel como capa
    compuesta (respira con `transform`) dentro del contexto 3D del teléfono inclinado; un `outline`
    transparente amplía la caja que se rasteriza, así sus bordes nunca quedan pegados a píxeles pintados, y ya
    no hay `::after` (la pupila de #112, una segunda caja que se movía con `left/top`). `mirada.mjs` revisa en
    píxeles reales, con la mascota en movimiento, las esquinas de su caja lejos del brillo (claro y oscuro,
    ×1 y ×2). En Chromium sin pantalla el artefacto no se reproduce (ni con GPU): confírmalo con un mouse real.
  - **Pendiente (opcional del Notion):** el punto del logo del header también mirando al cursor.
  - **Prueba:** `scripts/pruebas/mirada.mjs` espera por estado (rAF dentro de la página), no por tiempo
    (#88); verifica ángulos de las tres variantes en las cuatro esquinas, lateral mayor que vertical en
    píxeles proyectados, el regreso al centro exacto, el apagado durante el giro, que no haya pupila, el
    brillo del lado correcto y los bordes de la caja sin líneas.
- **CTAs magnéticos y tilt:** sólo puntero fino, sin reduced-motion. Los
  magnéticos toman únicamente `.button--primary` dentro del recorrido; desde #132 ninguno queda en la portada (la insignia de Google Play no se mueve: su área libre no debe depender del cursor).
- **Contadores (`scenes/contar.js`):** los números de Elementos y del
  Dashboard cuentan desde 0; el valor final ya está en el HTML.
- **«Cómo funciona» y preguntas frecuentes (`#como-funciona`, `#preguntas`):** contenido indexable debajo del recorrido
  (ver «Coreografía de scroll»). Los 3 pasos son una `<ol>` (numeración con contador CSS: es una secuencia real). Las
  preguntas usan `<details>/<summary>` nativo: accesible por teclado (Tab, Enter/Espacio) y para lectores de pantalla
  sin JS, la respuesta está en el HTML (indexable) y cierra la página unos cientos de píxeles más corta que con
  encabezados siempre abiertos (las guías, que son artículos, sí usan encabezados visibles). El marcador nativo se
  reemplaza por un chevron CSS; el foco es el anillo global `:focus-visible`. **Cada respuesta se cotejó con la política,
  los Términos y el código** (tabla en `.pm/landing-2026-11/contenido-cotejo.md` del monorepo). No escribas ahí
  «nunca cambia ni borra nada sin preguntarte» ni «nunca actúa a tus espaldas»: crear algo nuevo y marcar como hecho no piden
  confirmación; usa la redacción de `/organizar-tareas-con-ia/` (`validar` lo vigila en estas secciones).
- **«Lo que viene» y «Quién está detrás» (`#lo-que-viene`, `#quien-esta-detras`):** también después del recorrido. El orden
  final es: hero → recorrido (`#cta`) → Cómo funciona → Lo que viene → Preguntas frecuentes → Quién está detrás → Centro de
  privacidad → pie. «Lo que viene» sigue las decisiones de Harold (llamadas, Finanzas, iPhone, personalización y logros,
  avisos que se repiten): cada tarjeta lleva el chip «Próximamente» y **ninguna fecha, precio, etiqueta Premium ni lenguaje
  de compromiso** («estamos trabajando en», «queremos que»; nunca «pronto», «llegará», «próxima versión»); `validar` lo vigila.
  Finanzas dice que no hay conexión a bancos ni asesoría financiera. Llamadas no repite `#fase-llamada`: una línea y un
  enlace ancla. «Quién está detrás» es una línea con el nombre y la ciudad que el sitio ya publica y un enlace a `/privacidad/`
  (sin foto, redes ni correo nuevos).

### Vidrio sobre la malla (#100)

Tarjetas de vidrio ligero («Liquid Glass») sobre la malla encendida: **es el defecto de la portada, sin parámetro** (decisión
de Harold tras revisarlo). `index.html` trae `data-vidrio` en `<html>`, así que los estilos aplican desde el primer pintado
(sin esperar a JS: sin salto de «sin tarjeta» a «con tarjeta» ni CLS). Todo el estilo es CSS (`base.css`, bloque «VIDRIO»,
y los tokens `--vidrio-*` de `tokens.css`). La malla es la «referencia» (color de acento, líneas 0.10 → 0.30, puntos
0.28 → 0.56, distinta en claro (reposo 0.24 / 0.54) y oscuro (0.10 / 0.28), y a pleno también detrás de las fases: `--malla-*` y `--malla-recorrido: 1`).
Sin JS no hay malla (no hay canvas): las tarjetas quedan con relleno sólido sobre el fondo liso (`sin-js.css`).

- **Qué es vidrio:** relleno translúcido (`--vidrio-relleno`, **0.10**; en degradado, ×1.3 arriba y ×0.7 abajo),
  `backdrop-filter: blur(--vidrio-desenfoque 2px) saturate(1.5)`, aro con degradado luminoso (luz arriba, casi nada abajo;
  pseudo-elemento con `mask`), luz especular `inset` en el canto de arriba y sombra tenue. Todo por tokens, en claro y oscuro.
  Si un texto no alcanza el contraste, se ajusta **el color del texto** (tokens), no la transparencia ni el desenfoque.
- **Dónde:** cada fase del recorrido, el hero, «Tu día», «Cómo funciona», «Lo que viene», las preguntas y «Quién está detrás».
  El texto pequeño va siempre sobre vidrio; el titular y los títulos de sección (texto grande, AA = 3:1) van sueltos sobre
  la malla. Composición **separada**: píldora de vidrio para el kicker, título suelto y una tarjeta con los párrafos y el
  CTA; cada pregunta, paso y tarjeta de «Lo que viene» es su tarjeta.
- **Animación:** la tarjeta de una fase es el `::after` de la sección y su opacidad es la variable `--vidrio-op`, que
  revelar.js anima junto con la primera pieza (sin tarjeta vacía antes del texto). La salida en escritorio sigue
  desvaneciendo la sección entera; mientras su opacidad es < 1 la sección es raíz de fondo y el desenfoque deja de ver la
  malla (queda un relleno translúcido sin desenfoque durante ese desvanecimiento).
- **Móvil:** la franja del teléfono (`.stage`) sigue siendo opaca (tapa el texto que sube por detrás), pero malla.js pone siempre
  dentro un segundo canvas (`.malla-franja`) que repinta ahí el trozo de malla que le toca (traza otra vez la misma malla con el origen desplazado: copiar con `drawImage` rasterizaba el canvas principal dentro del cuadro y costaba ~5 ms con CPU ×4; la geometría se lee solo al hacer scroll o cambiar de tamaño; también bajo el degradado de abajo), así que la malla es continua de borde a borde. Prueba
  `vidrio-franja.mjs`. En móvil/tablet solo las tarjetas grandes llevan desenfoque; las pequeñas de una lista, relleno
  `--vidrio-fondo-movil` (relleno + 0.3) sin desenfoque.
- **Respaldos:** `@supports not (backdrop-filter)`, `prefers-reduced-transparency: reduce` y `prefers-contrast: more` →
  relleno sólido y sin desenfoque (con más contraste, además el aro es sólido).
- **Texto en acento:** al quitar los huecos de la malla, el kicker y los enlaces en línea de `<main>` usan
  `--color-on-accent-soft` (el tono de los chips) también sin vidrio: con el acento puro caían a 3.4–4.0:1 con el cursor
  encendiendo la malla debajo.
- **Contraste:** `node vidrio-contraste.mjs` (registrado en `todo.mjs`) mide en píxeles renderizados, con la malla en
  movimiento y el cursor real encima, títulos grandes contra 3:1 y todo el texto pequeño contra 4.5:1, en todas las secciones.
- **Malla del tema claro más visible que la del oscuro (#98):** en claro, `tokens.css` fija líneas 0.24 / 0.30 y puntos 0.54 / 0.56 (reposo / encendido); en oscuro siguen 0.10 / 0.30 y 0.28 / 0.56 (repetidos en los dos bloques oscuros, porque `:root` es el claro). La encendida por el cursor **no sube**: es la que fija el contraste del texto pequeño en AA (con 0.38 / 0.64 los párrafos sobre vidrio caían a 4.36:1 y con 0.55 / 0.85 a 3.22:1). Solo se subió la de reposo.
- **Parámetros de URL que quedan (diagnóstico):** `?malla=apagada`, `?malla-diagnostico=1`, `?malla-movil=…` y
  `?malla-forzar=…`. Se retiraron `?vidrio=1` (ya es el defecto; ponerlo no rompe nada), `?vidrio-forma=unica`,
  `?vidrio-relleno=`, `?vidrio-desenfoque=` y `?malla=referencia|pleno|medio|<n>`.

### Parte final de la portada (#102, «Escenas»)

Cómo funciona, Lo que viene, Preguntas frecuentes y Quién está detrás (los `.bloque` de `index.html`) se ven como cuatro escenas
centradas sobre la malla, con tarjetas de vidrio. **Solo es presentación**: el HTML, los textos y los enlaces no cambian, y todo
funciona sin JS (`<ol>`, `<ul>` y `<details>` nativos). El CSS está al final de `assets/css/base.css`, en el apartado «PARTE FINAL»
(va después del vidrio porque lo retoca; no hay hoja aparte, así que no hay petición extra y `versionar.py` no cambia).

- **Halo:** `.bloque > .container::before`, un degradado radial de acento detrás del título (`position: absolute`, `z-index: -1`,
  sin tamaño en el flujo: no mueve nada, CLS 0). El título lleva `margin-bottom: var(--space-3)` a propósito: el cuadro de
  texto de Baloo 2 es más alto que el glifo y, más cerca, el borde luminoso de la tarjeta de abajo cae dentro de ese cuadro y
  la medición de contraste lo toma como fondo claro (lo vimos: 1.6:1 que no era real).
- **Lo que viene:** rejilla de la parte vieja (3 + 2 en escritorio, 2 por fila hasta 900 px con la quinta a todo el ancho, 1 en
  móvil). Las cinco ideas siempre están visibles: sin carril, sin scroll horizontal, sin `mask-image` ni `scroll-snap`. El chip
  va arriba del título solo por orden visual (`flex-direction: column-reverse`); en el HTML sigue después.
- **Preguntas:** una columna de 46 rem, centrada. La pregunta abierta lleva anillo de acento y el color `--vidrio-texto-acento`.
- **Mini-ilustraciones de «Cómo funciona» (decorativas, sin elementos ni texto):**
  - `li::before` es el recuadro (alto `--c-alto: 7.25rem`) y lleva el número del paso con `content: counter(paso) / ""`
    (texto alternativo vacío: el lector ya anuncia la lista).
  - `h3::before` y `p::before` son las dos piezas de cada dibujo (`content: ""`), en `position: absolute` sobre el recuadro,
    colocadas con `top`/`left`/`right` en `rem` a partir de `--c-pad` (el relleno de la tarjeta). Los anchos usan
    `min(<rem>, calc(100% - …))` para encogerse con la tarjeta, de modo que no se salen a 320 px ni con letra grande; `li` lleva
    `overflow: hidden` como red.
  - Paso 1: dos burbujas (la de Yaruki lleva dos líneas de «texto» hechas con degradados). Paso 2: una tarjeta y una palomita;
    la palomita son dos degradados diagonales (`to top right` y `to bottom right`, bandas de 20 %) sobre un círculo verde.
    Paso 3: un aviso (punto + línea) y debajo una lista de dos renglones con puntos de color.
  - Como son pseudo-elementos vacíos no entran al árbol de accesibilidad: no hace falta `aria-hidden`. No dicen nada que el
    texto no diga. En `forced-colors` se ocultan (`display: none`) y las tarjetas llevan borde real.
  - Para cambiar un dibujo se editan solo las reglas `.pasos-lista > li:nth-child(n) h3::before / p::before`.
- **Contraste (`vidrio-contraste.mjs`):** además del texto, mide el **número del paso** (texto generado por `li::before`, grupo
  `numero`, 3:1 por ser grande) y agrupa las preguntas en `pregunta`. El número se oculta junto con el texto al medir.
- `prefers-reduced-motion`: lo único que se mueve es la transición de 200 ms del anillo de la pregunta abierta, y solo con
  `no-preference`. `prefers-contrast: more` y `forced-colors` tienen su bloque al final.

### Aviso de iPhone («avísame cuando salga»)

La CSP bloquea formularios, así que el aviso es un **enlace a un Google Group**. La URL vive en `assets/js/config.js`
(`IPHONE_AVISO_URL`, hoy `""`) y la regla es: **vacía ⇒ no se ve nada** (el HTML no trae el enlace ni texto que prometa
el aviso); **con URL ⇒ el enlace real está en el HTML** (mejora progresiva, sin JS). `validar` (regla `portada`) falla si la
constante y el HTML no coinciden, en cualquier dirección. Para activarlo (crear el grupo le toca a Harold):

1. Pon la URL en `config.js`: `export const IPHONE_AVISO_URL = "https://groups.google.com/g/<grupo>/";`
2. Pega este fragmento en `index.html`, dentro de la tarjeta «Yaruki para iPhone» (`#lo-que-viene`), justo después de su `</p>`:

```html
            <p class="aviso-iphone"><a data-aviso-iphone href="https://groups.google.com/g/<grupo>/">Avísame cuando salga la versión para iPhone</a></p>
```

3. Corre `node scripts/pruebas/validar.mjs`, sube el `lastmod` de `/` y, si quieres, menciona el aviso en la respuesta de
   iPhone de `#preguntas` (cambia HTML y JSON-LD a la vez).

### Testimonios (preparado, sin usar)

Todavía no hay testimonios y **no hay marcado ni texto de ejemplo** en el HTML. Las clases están listas en `base.css`
(`.testimonios`, `.testimonio`). Cuando existan, y **solo con permiso por escrito de cada persona** (nombre o alias tal como
lo autorice), agrega una sección después de «Cómo funciona» con este marcado, quita la comprobación de testimonios de
la regla `portada` en `validar.mjs` en la misma PR, y no agregues `Review` ni `aggregateRating` al JSON-LD (están prohibidos):

```html
<section id="testimonios" class="bloque" aria-labelledby="titulo-testimonios">
  <div class="container">
    <h2 class="fase-titulo" id="titulo-testimonios">Lo que dicen quienes lo prueban</h2>
    <ul class="testimonios" role="list">
      <li>
        <figure class="testimonio">
          <blockquote><p>…texto autorizado…</p></blockquote>
          <figcaption>Nombre o alias autorizado, tester de la beta</figcaption>
        </figure>
      </li>
    </ul>
  </div>
</section>
```

## Íconos e imagen para compartir (`assets/img/`)

- `favicon.svg`: la mascota (círculo `#6C5CE0`). Es el ícono que usan los
  navegadores con SVG.
- `favicon-32.png`: el mismo SVG rasterizado a 32 px con fondo transparente
  (`magick -background none -density 600 favicon.svg -resize 32x32`), para
  los navegadores sin favicon SVG.
- `/favicon.ico` (raíz del repo, 16/32/48 px, mismo origen): lo piden solos
  los navegadores en las páginas que no declaran ícono (las legales y la
  404, que no se tocan); sin él, cada visita dejaba un 404 en la consola.
- `apple-touch-icon.png` (180×180): la mascota con su halo sobre el fondo
  claro del sitio, sin transparencia (iOS redondea las esquinas solo).
- `og-yaruki.png` (1200×630): nombre, significado, lema y mascota, para
  Open Graph y Twitter/X. Se generó con Chromium headless desde una página
  HTML con las fuentes de `assets/fuentes/` (el `やる気` con Noto Sans CJK
  del sistema) y se pasó a PNG de 8 bits con ImageMagick (~20 KB).

Los metadatos `og:*` y `twitter:*` de `index.html` apuntan a
`https://yarukiapp.com/`, con URL absoluta (las redes no resuelven
rutas relativas). Si cambia el dominio, actualizarlos junto con
`<link rel="canonical">`.

## Librerías vendorizadas (`assets/js/vendor/`)

Nada de CDN (regla del plan y de la CSP del droplet, `script-src 'self'`).
Descargadas con `npm pack <paquete>` y copiados sólo los `.min.js` que hacen
falta — no quedó ningún `node_modules/`/`package.json` en el repo.

- **GSAP 3.15.0 + ScrollTrigger 3.15.0** (`gsap.min.js`, `ScrollTrigger.min.js`)
  — **en uso desde la etapa 4** (`assets/js/stage.js`, toda la coreografía de
  scroll), inyectados por `main.js` (`cargarVendor`, en orden) y no como
  `<script defer>` del `<head>`: ver «Presupuesto de rendimiento» (el `defer` hacía que
  Lighthouse contara los ~115 KB de GSAP como bloqueantes del primer pintado). Licencia: **Standard "No Charge" GSAP License**
  de Webflow (dueño de GSAP desde la adquisición a GreenSock) — gratuita
  para uso comercial o no comercial en sitios/apps siempre que la persona
  que usa el sitio no pague una cuota por acceder a él o a una parte de él
  (que es el caso de esta landing: pública y gratuita). Texto oficial
  íntegro (incluye cláusulas de Amendments, FAQ y fechas: vigente 2025-04-30,
  modificada 2025-05-30) en `assets/js/vendor/LICENSE-GSAP.txt`, fuente
  <https://gsap.com/standard-license/>, recotejado el 2026-11-10 (el
  2026-10-04 se había citado de forma abreviada). Los dos `.min.js` son
  idénticos byte a byte a `dist/` de `npm pack gsap@3.15.0`.
- **canvas-confetti 1.9.4** (`canvas-confetti.min.js`) — el confeti del
  logro. No va en el `<head>`: `scenes/logro.js` lo carga recién cuando monta
  la escena (al acercarse a Hábitos) y nunca con reduced-motion. Licencia **ISC** (permisiva, equivalente a
  MIT/BSD-2), texto completo en `assets/js/vendor/LICENSE-canvas-confetti.txt`
  (idéntico al `LICENSE` de `npm pack canvas-confetti@1.9.4`; el
  `canvas-confetti.min.js` es byte a byte `dist/confetti.browser.js` de ese
  paquete, verificado el 2026-11-10).
- **three.js 0.188.0** (`three-telefono.min.js`, solo las piezas que usa `telefono3d.js`; ~137 KB con gzip) — el cuerpo
  3D del teléfono. Se genera con `cd scripts/telefono3d && npm ci && npm run generar` (esbuild; el sitio sigue sin
  build). Licencia **MIT**, texto en `assets/js/vendor/LICENSE-three.txt`.
- **Íconos de las escenas** (no son librerías, son paths copiados en `assets/js/icons.js` y `scenes/chat.js`): los de
  tipo de Elemento vienen de `IconosBento.kt` de la app, que los toma de **Lucide** (ISC; «calendar» deriva de Feather,
  MIT), y los de la barra inferior, el botón del asistente y el check de las preguntas son paths literales de
  **material-icons-core 1.6.8** (Apache-2.0). Textos completos en `assets/js/LICENSE-iconos.txt`; `licencias.py` lo
  verifica.

### Desviaciones deliberadas de la app en las escenas

Las escenas copian la app; estas diferencias son a propósito y se anotaron como hallazgo para android:

- **Etiqueta del destino activo de la barra inferior** (`.ps-nav-item--activo span`): `acentoTexto` en vez de
  `primary`. Con `primary` sobre la barra (surface + 8.2 % de primary por `tonalElevation 3.dp`) mide 4.46:1 en claro
  y 4.45:1 en oscuro, bajo AA para texto de 11sp; con `acentoTexto`, 4.85:1 y 5.27:1. El ícono sigue en `primary`.

## Fuentes autoalojadas

**Portada:** usa `assets/fuentes/*-latin.woff2`, recortes de los mismos 7
pesos hechos con `fonttools subset` (rango: U+0000-00FF, U+0131, U+0152-0153,
U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122,
U+2190-2193, U+2212, U+2713, U+2022; `--layout-features='*'`). De 431 KB a
109 KB. Si se agrega texto con caracteres fuera de ese rango, regenerarlos
desde `assets/fonts/` con el mismo comando (por eso se conservan, aunque ya ninguna página los
carga). Las legales, las guías y la 404
usan los mismos recortes vía `fonts.css` (desde la auditoría integral, pasada 1:
con los originales de 291 KB la simulación de Lighthouse móvil ponía las
fuentes en la ruta del LCP en ~1 de cada 3–5 corridas, LCP ~2.85 s; con los
recortes, ~1.65 s). Las guías además precargan Baloo 2 ExtraBold y Manrope
Regular (sin eso el titular largo de `/organizar-tareas-con-ia/` ganaba un
renglón al llegar la fuente: CLS 0.026 a 412 px). Las fuentes de respaldo de `fonts.css`
("Baloo 2 Fallback", "Manrope Fallback": Arial con `size-adjust` y
`ascent/descent-override` medidos con fonttools contra la fuente real, una cara
por grupo de pesos) evitan el CLS del cambio de fuente (#24, antes 0.134 en
`/eliminar-cuenta/`). Como en Android no hay Arial ni Liberation Sans, hay un
segundo respaldo, "Baloo 2 Fallback Roboto" / "Manrope Fallback Roboto"
(`local("Roboto")` con sus propias métricas), puesto después en la pila de
`tokens.css`; sin él, en Android el CLS volvía a 0.098. Si cambias las fuentes o el texto de esas páginas,
revisa con `node scripts/pruebas/cls.mjs`.

**Originales (`assets/fonts/`):**

Convertidas de los `.ttf` de `asistente-android/app/src/main/res/font/` con
`woff2_compress` (paquete `woff2` del sistema; no se usó `fonttools` porque no
estaba instalado y no había `pip`/`pipx` disponibles en este entorno — si se
necesita subsetting más agresivo más adelante, instalar
`pip install --user fonttools brotli` y usar `fonttools subset`).

Licencia: **SIL Open Font License 1.1**, un archivo por familia, **copia
byte a byte** del `OFL.txt` canónico (en `assets/fonts/` y `assets/fuentes/`):

| Familia | Archivo | Copyright (línea 1, tal cual) | Reserved Font Name |
|---|---|---|---|
| Baloo 2 (Ek Type) | `OFL-Baloo2.txt` | `Copyright 2019 The Baloo 2 Project Authors (https://github.com/EkType/Baloo2)` | ninguno |
| Manrope (Mikhail Sharanda) | `OFL-Manrope.txt` | `Copyright 2018 The Manrope Project Authors (https://github.com/googlefonts/manrope)` | ninguno |

**Verificado el 2026-11-10** contra `google/fonts@5bb2873` (`main` ese día):
`ofl/baloo2/OFL.txt` (último cambio `8e0cd05`) y `ofl/manrope/OFL.txt`
(último cambio `16c2976`); URLs
<https://github.com/google/fonts/blob/5bb28733cec313b63fbd415b574b5ae35c8aa8b8/ofl/baloo2/OFL.txt>
y `.../ofl/manrope/OFL.txt`. Baloo 2 coincide también con los repos de origen
(`EkType/Baloo2-Variable` y `yanone/Baloo2-Variable` en `da523df`, la
referencia de `ofl/baloo2/upstream_info.md`). Manrope: `aaronbell/manrope` en
`6f81ebe` (byte a byte el `.ttf` de google/fonts) trae "Copyright 2018 ...
(sharanda/manrope)", repo hoy borrado.

- **Qué estaba mal:** un solo `OFL.txt` con los dos copyright juntos (no existe
  en ninguna fuente), con el texto de la licencia re-envuelto y el aviso de
  Manrope sin URL. Ahora cada familia lleva su archivo exacto.
- **Reserved Font Name:** ninguna de las dos familias lo declara (la línea
  "with Reserved Font Name ..." no existe en ninguno de los dos OFL). Los
  `.woff2` completos y los recortes a rango latino (`fonttools subset`)
  conservan los nombres originales sin problema; la cláusula 3 no aplica.
  Convertir a woff2 y recortar son "Modified Version" permitidas por la
  cláusula de permiso; se redistribuyen con la misma licencia y su aviso
  (cláusulas 2 y 5).
- **Discrepancia de upstream (informativa):** la cadena de copyright
  *incrustada* en los `.ttf` de Manrope (name ID 0) dice "Copyright 2019 ...
  (https://github.com/sharanda/manrope)", mientras los OFL de google/fonts y de
  aaronbell dicen 2018, y el `METADATA.pb` de google/fonts dice 2019 +
  googlefonts/manrope. Se conserva el OFL canónico de google/fonts y no se
  modifican los metadatos de las fuentes. Los 14 `.woff2` se comprobaron: son
  Baloo 2 v1.700 y Manrope v4.504 (nombres internos intactos).
- **Verificación automática:** `python3 -I scripts/pruebas/licencias.py`
  (hashes de los OFL canónicos, copyright, ausencia de RFN, licencias de
  `vendor/`).

## Pendientes / marcadores (no inventar al publicar)

1. ~~Retención de backups~~ → **resuelto 2026-10-04: 30 días** (decisión del dueño), con cron de rotación en el droplet. El plazo ARCO usa el artículo 31 de la LFPDPPP 2025 (20 días para responder, 15 para hacer efectivo, ampliables una vez).
2. ~~Atribución exacta de las fuentes~~ → **resuelto 2026-11-10** (ver "Fuentes autoalojadas": OFL canónicos de google/fonts@5bb2873, sin Reserved Font Name; licencia de GSAP completada).
3. El badge de App Store en `index.html` queda deshabilitado (decisión 3.2 del
   plan). Hecho el 2026-11-24 (#132): con la ficha pública en producción, el CTA es la insignia
   «Descárgala en Google Play» (decisión 3.8) y el JSON-LD gana `installUrl`.
4. ~~Texto del hero y el lema sin cerrar~~ → **resuelto, punto de control 2:**
   titular/subtítulo de la opción B + el significado chico arriba (ver
   "Coreografía de scroll" y el reporte de esa sesión).
5. ~~Elementos sin sección de texto propia~~ → **resuelto, punto de control
   2:** `#fase-elementos`, enganchada al recorrido (chat → Elementos →
   hábitos → llamada → Dashboard) y coreografiada igual que las demás.
6. ~~`gsap.matchMedia()` no reacomoda el teléfono al cruzar de rama~~ →
   **resuelto (M1):** al cruzar 1024 px o cambiar "reducir movimiento" se
   re-mide y se vuelve a la misma sección.
7. **Gestos táctiles (parcialmente resuelto, 2026-11-11):** `scripts/pruebas/tactil.mjs` ya
   recorre el sitio con eventos táctiles reales de Pixel 7 e iPhone 15 emulados sobre Chromium
   (sin fallos de coreografía). **Sigue pendiente en teléfono real**, porque WebKit no corre en la
   máquina de desarrollo: el *momentum* de Safari/iPhone (scroll con inercia y barra de URL
   que se encoge) **no se probó**; Harold lo prueba al publicar. Igual con
   (a) el respaldo de fuentes sobre Roboto en Android real (que el titular y el subtítulo del hero
   no salten al cargar; Chrome de Android 12+ resuelve `local("Roboto Bold")` con la Roboto variable) y
   (b) el silabeo (`hyphens`) de la tabla de `/privacidad/` en Android y Safari. El checklist está en el
   runbook de publicación de `asistente-ia-ops`.

## Fuentes citadas (verificación, no en la página pública)

- **Vertex AI y entrenamiento de modelos:** según la documentación pública de
  Google Cloud, por defecto Google Cloud no usa los datos del cliente
  (prompts, respuestas) para entrenar sus modelos fundacionales, y no los usa
  para entrenar o afinar ningún modelo sin permiso explícito del cliente —
  permiso que este proyecto no otorga. Fuentes:
  - Google Cloud, *Generative AI, Privacy, and Google Cloud* (whitepaper, ago. 2023):
    <https://services.google.com/fh/files/misc/genai_privacy_google_cloud_202308.pdf>
  - Google Cloud, *Gemini Enterprise Agent Platform and zero data retention*:
    <https://docs.cloud.google.com/vertex-ai/generative-ai/docs/vertex-ai-zero-data-retention>
  - Nota: por defecto Vertex AI guarda el input/output por 24 horas para
    reducir latencia y puede registrar prompts para monitoreo de abuso; esto
    es compatible con la sección 7 de la política ("conservamos mientras la
    cuenta esté activa", ya que esa ventana de 24h es de Google, no nuestra) y
    no contradice el "uso limitado" declarado.
- **LFPDPPP 2025:** la ley nueva fue publicada el 20 de marzo de 2025,
  reemplaza a la INAI con la Secretaría Anticorrupción y Buen Gobierno como
  autoridad, y **elimina la obligación de informar sobre transferencias en el
  aviso de privacidad** (artículo 15 reformado). Pese a eso, la política de
  Yaruki **sí declara la transferencia internacional** (sección 5) porque
  Google Play lo exige igual y es una buena práctica de transparencia.
  Fuentes:
  - Basham, *Nueva Ley Federal de Protección de Datos Personales en Posesión
    de los Particulares publicada en el DOF*:
    <https://basham.com.mx/en/nueva-ley-federal-de-proteccion-de-datos-personales-en-posesion-de-los-particulares-publicada-en-el-diario-oficial-de-la-federacion/>
  - Pirani Risk, *LFPDPPP: Guía de la Ley de Protección de Datos en México*:
    <https://www.piranirisk.com/es/hub-regulatorio/lfpdppp-ley-proteccion-datos-mexico>
  - Plazo ARCO (sección 9 de la política y `/eliminar-cuenta`): **artículo 31 de la LFPDPPP 2025**, indicado por el dueño el 2026-10-04: máximo 20 días para comunicar la respuesta desde que se recibe la solicitud y 15 días para hacerla efectiva, ampliables una sola vez por un periodo igual. Se escribe como "días", sin "hábiles".

## Después de publicar (IndexNow)

IndexNow avisa a Bing, Yandex, Seznam, Naver y otros de las URLs que cambiaron (Google no participa: para Google
siguen valiendo Search Console y el sitemap). La clave vive en `72d573f4443baf5a20fc8627fb495555.txt`, en la raíz:
el protocolo exige publicarla (no es un secreto) y su contenido es exactamente la clave. Caddy no la oculta
(el `hide` del bloque de Caddy solo cubre `.git*`, `README.md`, `scripts`, `package.json`, `package-lock.json` y `node_modules`). Tras publicar el tag en el droplet:

```bash
curl -s https://yarukiapp.com/72d573f4443baf5a20fc8627fb495555.txt   # debe imprimir exactamente la clave
```

Después de cada publicación, desde tu laptop y con el repo ya actualizado (avisa solo de las páginas del
sitemap cuyo HTML cambió en el rango de commits):

```bash
python3 scripts/indexnow.py --desde <commit-publicado-antes>          # SIMULACIÓN: imprime lo que mandaría
python3 scripts/indexnow.py --desde <commit-publicado-antes> --enviar # lo manda (api.indexnow.org)
```

También: `--urls URL ...` (URLs explícitas del mismo host) y `--todas`. Con `--enviar` comprueba antes que la clave
ya esté publicada y responde `200`/`202` (ok) o `403`/`422` (clave sin publicar / URLs de otro host). El dominio sale
de `scripts/sitio.json`, así que tras la mudanza a dominio propio el aviso sigue solo (la clave viaja con el repo).

## Mudanza a dominio propio

**Registro (2026-11-20):** el sitio se muda de `https://yaruki.hjgr.dev` a **`https://yarukiapp.com`**.
La mudanza va por etapas; esto es lo hecho y lo que falta.

El dominio vive en **un solo lugar**: `scripts/sitio.json` (hoy `{"origen": "https://yarukiapp.com"}`).
`scripts/dominio.py` (solo biblioteca estándar) reescribe a partir de ahí todas las URLs
absolutas, de forma idempotente, sin build (sigue valiendo para una mudanza futura):

```bash
python3 scripts/dominio.py --check                            # no escribe; sale ≠ 0 si algo no coincide
python3 scripts/dominio.py --origen https://otro.example      # fija sitio.json y reescribe (ejemplo)
python3 scripts/dominio.py                                    # reescribe al origen de sitio.json
```

Reescribe: `canonical` y `alternate`, `og:url`, `og:image`, `twitter:image`/`twitter:url`, cualquier
`href`/`src`/`content` absoluto al dominio propio (por ejemplo un `<a href>` absoluto), las cadenas URL
del JSON-LD cuyo host es el propio, `sitemap.xml` y `robots.txt`. Las páginas nuevas (carpetas con
`index.html`) se descubren solas. Lo que **no** reescribe, lo reporta y sale con 1: una URL de otro host
en `@id`/`url`/`image`/`logo`/`item`/`mainEntityOfPage` del JSON-LD (puede ser un sitio externo
legítimo; si lo es, agrega su host a `EXTERNOS` en `dominio.py` y `validar.mjs`) y cualquier «fuga» del
dominio viejo en JS, CSS, JSON/manifest, XML, TXT, SVG o texto del HTML (se corrige a mano).
`validar` lee `sitio.json` (no tiene el dominio escrito) y su regla `dominio` falla si queda una
URL absoluta propia con otro origen; `todo.mjs` corre `dominio.py --check` y sus pruebas
(`scripts/pruebas/test_dominio.py`, que prueban el viaje de ida y vuelta byte a byte). Ojo: tras la mudanza, `--check`
ya no ve el dominio anterior como propio; por eso `test_dominio.py` (clase `DominioAnterior`) busca `yaruki.hjgr.dev`,
con o sin esquema, en todo el árbol salvo las excepciones de abajo.

**Excepciones deliberadas** (el dominio viejo, `yaruki.hjgr.dev`, puede seguir apareciendo ahí):
- Este README (documenta la mudanza, el dominio viejo como origen de la redirección y el despliegue).
- `scripts/pruebas/test_dominio.py` (usa hosts de ejemplo como dato de prueba, su origen de partida sale de `sitio.json`, y
  nombra el dominio anterior para buscarlo).
- `dev.yaruki.hjgr.dev`: la vista previa con contraseña, que se queda en el dominio viejo (no es el sitio público).
- `privacidad@hjgr.dev`: es el **correo** de contacto, no la URL del sitio. Sigue igual mientras
  el buzón siga en `hjgr.dev`; si algún día se muda, es un buscar-y-reemplazar aparte en las 4 páginas
  (los textos legales no nombran el dominio del sitio, solo ese correo).
- `dev.hjgr.yaruki` (identificador del paquete en Play) y `asistente.hjgr.dev` (la API): no son el sitio.

### Estado de la mudanza

Hecho:
- **Dominio elegido:** `yarukiapp.com` (2026-11-20).
- **DNS:** hecho.
- **Caddy, bloque nuevo (2026-11-20, «primera recarga»):** el servidor ya sirve `yarukiapp.com` con una copia exacta del
  bloque de «Despliegue §3» (mismo clon `/var/www/asistente-landing`, mismas cabeceras, CSP y `hide`), con log propio
  en `/var/log/caddy/yarukiapp-access.log`, y `www.yarukiapp.com` redirige con 301 a `https://yarukiapp.com{uri}`.
  La «primera recarga» no tocó `yaruki.hjgr.dev`.
- **Repo:** PR #130 (`python3 scripts/dominio.py --origen https://yarukiapp.com`: canonical, OG, Twitter, JSON-LD, enlaces
  absolutos, `sitemap.xml`, `robots.txt`, `sitio.json`; `lastmod` de las 6 URLs y este README). Publicado el 2026-11-20
  con el tag `publicable-2026-11-20a`.
- **IndexNow** del dominio nuevo: enviado el 2026-11-20 (respuesta `202`).
- **Redirección 301 del dominio viejo (2026-11-20, «segunda recarga»):** `yaruki.hjgr.dev` redirige a
  `https://yarukiapp.com{uri}` conservando ruta y query. Siguen sirviéndose **sin redirigir**, desde el dominio viejo, dos
  archivos: `/google9633e8d6c904333e.html` (verificación de Search Console: no sigue redirecciones a otro dominio y la
  propiedad vieja debe seguir verificada para «Cambio de dirección») y la clave de IndexNow
  (`/72d573f4443baf5a20fc8627fb495555.txt`). En la misma recarga, las cabeceras de seguridad pasaron a un snippet
  compartido que también cubre los 404. El bloque real, los scripts de las dos recargas, sus respaldos y el rollback
  están en el repo de ops: `docs/entornos-landing.md` e `infra/caddy/`. Comprueba con
  `curl -sI https://yaruki.hjgr.dev/privacidad/ | head -3` (301 y `location: https://yarukiapp.com/privacidad/`).
  Plan: mantener el 301 indefinidamente (Google recomienda al menos un año:
  <https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes>).

Pendiente:
1. **Los archivos `google9633e8d6c904333e.html` y `72d573f4443baf5a20fc8627fb495555.txt` no se borran del repo:** el dominio
   viejo los sirve desde este mismo clon. Mantenerlos al menos 6 meses.
2. **Search Console y Bing Webmaster Tools** (Harold): dar de alta y verificar el dominio nuevo, «Cambio de dirección» desde la
   propiedad vieja, enviar el sitemap nuevo. La guía detallada vive en el repo de ops, `docs/guia-buscadores-landing.md`.
3. **App Android:** las URLs legales de `app/src/main/res/values/enlaces_legales.xml` siguen apuntando al dominio viejo
   (funcionan por el 301): issue `asistente-android#203`.
4. **Backend:** referencias al dominio viejo (comentario de `config/legal.php`, runbooks): issue `asistente-backend#414`.
5. **Correo:** `privacidad@hjgr.dev` no cambia hasta la tanda de correos.
6. **Vista previa:** `dev.yaruki.hjgr.dev` se queda por ahora en el dominio viejo (mudarla: `asistente-ia-ops#30`).
7. **Ficha de Play Console y backlinks** (perfil de GitHub, descripción del repo): actualizar al dominio nuevo cuando se
   decida (sin verificar en esta tanda).

Sin cambios: la **API** `asistente.hjgr.dev` y los App Links (usan el dominio de la API, no el de la landing; `/.well-known/` de la
landing no se toca). El enlace de Google Play (`[data-cta-play]`) apunta a la ficha de la tienda y no depende del dominio. La
política de privacidad y los Términos no nombran el dominio del sitio (solo el correo).

## Despliegue (NO ejecutado — sólo instrucciones para cuando el dueño lo apruebe)

### 1. DNS en Cloudflare

Agregar un registro:

| Tipo | Nombre | Destino | Proxy |
|---|---|---|---|
| A | `yaruki` | `159.223.135.90` | **DNS only** (nube gris, no naranja) |

Igual que `asistente.hjgr.dev`, para que Caddy pueda emitir el certificado TLS
directamente con el reto HTTP-01/TLS-ALPN sin que Cloudflare intercepte la
conexión.

### 2. Clonar el repo en el droplet

Caddy corre como el usuario de sistema `caddy`, que no puede leer dentro de
`/home/harold2003` (permisos `700` del home). Por eso el repo se clona fuera
del home, en `/var/www`:

```bash
ssh <usuario>@<droplet>
sudo mkdir -p /var/www
sudo chown harold2003:harold2003 /var/www
git clone <url-del-repo> /var/www/asistente-landing
chmod -R a+rX /var/www/asistente-landing
```

(El repo ya existe en GitHub, es **público a propósito** como estrategia de SEO
(`69Harold69/asistente-landing`, rama `main`) y el droplet lo tiene clonado en
`/var/www/asistente-landing`. Se actualiza **por tag** (ver «5. Publicar una versión»); no hace falta
recargar Caddy salvo que cambie el Caddyfile. La última publicación es `cc51b60` del 2026-11-02, anterior
a los tags.)

### 3. Bloque de Caddy

Agregar al `Caddyfile` del droplet (junto al bloque existente de
`asistente.hjgr.dev`), **sin tocarlo**:

```caddyfile
yarukiapp.com {
	root * /var/www/asistente-landing
	encode gzip zstd

	try_files {path} {path}/index.html {path}.html

	# El sitio se sirve desde el clon del repo: nunca exponer `.git` (todo el
	# historial) ni los archivos que no son del sitio.
	file_server {
		hide .git* README.md scripts package.json package-lock.json node_modules
	}

	# Recursos estáticos: caché larga. Sin hash en los nombres, así que
	# `max-age` de un día + `stale-while-revalidate`: un despliegue se ve a
	# más tardar al día siguiente sin perder las visitas repetidas rápidas.
	# Si se agregan hashes a los nombres, subir a `max-age=31536000, immutable`.
	@recursos path /assets/*
	header @recursos Cache-Control "public, max-age=86400, stale-while-revalidate=604800"

	handle_errors {
		rewrite * /404.html
		file_server
	}

	header {
		Strict-Transport-Security "max-age=31536000"
		X-Content-Type-Options "nosniff"
		Referrer-Policy "strict-origin-when-cross-origin"
		Permissions-Policy "geolocation=(), camera=(), microphone=(), interest-cohort=()"
		Content-Security-Policy "default-src 'self'; img-src 'self' data:; style-src 'self'; font-src 'self'; script-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
		-Server
	}
}

www.yarukiapp.com {
	header {
		Strict-Transport-Security "max-age=31536000"
		X-Content-Type-Options "nosniff"
		Referrer-Policy "strict-origin-when-cross-origin"
		-Server
	}
	redir https://yarukiapp.com{uri} permanent
}
```

Notas:
- **Dominio:** el bloque principal es `yarukiapp.com` (antes `yaruki.hjgr.dev`; ver «Mudanza a dominio propio»). En el servidor tiene
  además un log propio, `/var/log/caddy/yarukiapp-access.log`, que este README no reproduce.
- **CSP:** todo el JS (GSAP, ScrollTrigger y canvas-confetti vendorizados en
  `assets/js/vendor/`, más los módulos propios) y las fuentes se sirven
  desde el mismo origen, así que `script-src 'self'` y `font-src 'self'`
  alcanzan. No hay nada inline: los estilos que calcula JS van por CSSOM
  (`el.style.setProperty`), que la CSP permite.
- **`hide`:** el repo se clona tal cual en `/var/www`; sin esto,
  `https://yarukiapp.com/.git/config` (y con él todo el historial) quedaba
  público.
- **`hide`: todo lo que está en el clon y no es del sitio.** El droplet sirve el clon
  tal cual, así que cualquier archivo del repo que no sea del sitio sería descargable. Lista
  (2026-11-11), con lo que cubre cada patrón:
  - `.git*`: `.git` (todo el historial), `.gitignore` y, si algún día existen, `.github`/`.gitattributes`.
  - `README.md`: este documento.
  - `scripts`: la carpeta de herramientas completa. **Los únicos `package.json` y `package-lock.json`
    del repo viven dentro de `scripts/pruebas/`**, así que `scripts` ya los cubre; se listan aparte
    por si alguna vez aparecen en la raíz. `node_modules` igual (está en `.gitignore`).
  - **Sí se sirve** (no se oculta): `google9633e8d6c904333e.html`, `72d573f4443baf5a20fc8627fb495555.txt`
    (clave de IndexNow), `robots.txt`, `sitemap.xml`, `404.html`, `favicon.ico`, `assets/` completo
    (incluidas las licencias `assets/**/OFL-*.txt` y `LICENSE-*.txt`), las páginas y `/.well-known/` si existiera.
  - **Cómo lo interpreta Caddy** (documentación de `file_server`,
    https://caddyserver.com/docs/caddyfile/directives/file_server): los patrones son rutas del
    *sistema de archivos*, no de la URL; un patrón **sin separador de ruta es un nombre que se oculta
    en cualquier profundidad** (archivo o carpeta, y con ella todo su contenido), admite comodines, la
    comparación distingue mayúsculas, y la propia documentación advierte que no es una frontera de seguridad. Por lo mismo
    **no debe existir bajo `assets/` ni en otro lugar del sitio un archivo o carpeta llamado `scripts`,
    `README.md`, `package.json`, `package-lock.json`, `node_modules` ni que empiece con `.git`**: quedaría oculto. Hoy no hay ninguno
    (lo comprueba la regla `hide-readme` de `validar`).
  - Comprobado el 2026-11-11 con Caddy 2.11.9 oficial sirviendo una copia del repo: 404 en `/scripts/pruebas/package.json`,
    `/scripts/dominio.py`, `/README.md`, `/.git/config`, `/.gitignore`, `/.github/…`; 200 en las páginas, la clave de IndexNow,
    `sitemap.xml`, `robots.txt`, `404.html`, `favicon.ico`, `google9633e8d6c904333e.html`, `/.well-known/…` y las licencias bajo `assets/`.
  - Para aplicarlo en el droplet y verificarlo, sigue el runbook de publicación de `asistente-ia-ops`
    (`docs/runbook-publicacion-landing-2026-11.md`). El servidor de pruebas (`scripts/pruebas/lib/servidor.mjs`, `HIDE_CADDY`)
    emula este mismo `hide` y `validar` falla si dejan de coincidir.
- **Caché de `/assets/*`:** ver el comentario en el bloque. El HTML no lleva
  `Cache-Control` propio: Caddy manda `ETag`/`Last-Modified` y el navegador
  revalida en cada visita, así que un despliegue se ve al instante.
- **HSTS:** sólo `max-age`, sin `includeSubDomains` ni `preload`. Es un
  subdominio propio con su propio certificado; `preload` compromete al dominio
  raíz completo con los navegadores de forma casi irreversible, y no
  corresponde decidirlo desde el bloque de un subdominio.
- **`-Server`:** quita la cabecera `Server` de la respuesta para no anunciar
  la versión de Caddy.
- **`handle_errors`:** sirve `404.html` (en la raíz del repo, con los mismos
  tokens del sitio) para cualquier error, en vez de la página en blanco por
  defecto de Caddy. Caddy conserva el código de estado original de la
  petición (404, 500, etc.) aunque el cuerpo sea el de `404.html`.
- Se quitó el matcher `@tieneBarra` de una versión anterior de este bloque:
  quedaba definido pero nada lo usaba.

### 4. Validar, recargar y verificar

```bash
# recarga SOLO si valida (el `&&` lo impide si falla); nunca `restart`, que cortaría también la API
sudo -u caddy -H caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy

# Verificación: debe responder 200 con las cabeceras de seguridad de arriba.
curl -sI https://yarukiapp.com/privacidad/ | head -5
```

Validar primero es obligatorio: un error en el bloque nuevo no debe tumbar
`asistente.hjgr.dev`. **Siempre como el usuario del servicio** (`sudo -u caddy -H`): `caddy validate`
abre (y crea si no existe) los archivos que el Caddyfile pide, p. ej. un archivo de `log`; si lo corres
como root queda con dueño `root`, Caddy (usuario `caddy`) ya no puede abrirlo y la recarga o el próximo
arranque fallan. Si `curl` no devuelve `200` o faltan las cabeceras,
revisar el bloque antes de dar el despliegue por terminado.

### 5. Publicar una versión (por tag)

El droplet **no** hace `git pull` a ciegas: publica un **tag** `publicable-AAAA-MM-DD<letra>` (por ejemplo
`publicable-2026-11-11a`).

- **Qué es un tag `publicable-*`:** una versión de `main` que el PM etiqueta (tag anotado, empujado a
  GitHub) solo después de: (1) correr `python3 scripts/versionar.py` en `main` (reescribe los `?v=` de
  cache busting; ver «Cache busting»), (2) comprobar que `python3 scripts/versionar.py --check` sale con
  `0`, (3) `node scripts/pruebas/todo.mjs` en verde y (4) una auditoría de cierre. Un commit de `main`
  sin tag **no** se considera publicable (puede tener `?v=` desactualizados).
- **Publicar:**

  ```bash
  cd /var/www/asistente-landing
  git fetch --tags
  git checkout <tag>                      # p. ej. publicable-2026-11-11a
  git describe --tags --exact-match       # debe imprimir ese mismo tag
  git rev-parse --short HEAD              # debe ser el commit que el PM entregó junto con el tag
  curl -sI https://yarukiapp.com/privacidad/ | head -5
  ```

- **Qué tag está publicado:** `cd /var/www/asistente-landing && git describe --tags --exact-match`
  (si imprime `fatal: no tag exactly matches`, el clon está en un commit sin tag, como `cc51b60`).
- **Rollback:** `git checkout <tag-anterior>` (o el commit anterior si no tenía tag) y volver a verificar.
  Es instantáneo; no hay compilación.
- **Un tag publicado nunca se mueve ni se reutiliza.** Si hace falta corregir algo, el PM crea otro con la
  letra siguiente (`publicable-2026-11-11b`). Por eso `git fetch --tags` no lleva `--force`: si alguien
  moviera un tag que el droplet ya tiene, git lo rechaza (`would clobber existing tag`) y el clon se
  quedaría con el viejo; la comprobación de `git rev-parse --short HEAD` contra el commit entregado lo detecta.
  Detente y avisa en vez de forzarlo.
- **«detached HEAD» es lo esperado:** `git checkout <tag>` deja el clon sin rama. Git lo avisa y no es un
  error; por eso `git pull` ya no aplica ahí.
- **No se edita nada a mano en el droplet.** El clon debe quedar idéntico al tag (`git status` limpio). Todo
  cambio pasa por una PR, `main`, `versionar.py` y un tag nuevo. Si hay cambios locales, `git checkout`
  se negará o los arrastrará: no los guardes ni los descartes sin revisarlos.
- **Solo si cambió el Caddyfile** (no las páginas):

  ```bash
  sudo -u caddy -H caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
  curl -sI https://yarukiapp.com/privacidad/ | head -5   # volver a verificar, igual que en el paso 4
  ```

No toca Sail ni el worker de colas del backend. Impacto en RAM: despreciable.

## Pruebas y revisión visual

Herramientas en `scripts/pruebas/` (detalle de cada comando y de las decisiones en su
`README.md`). Preparación: `cd scripts/pruebas && npm ci && npx playwright install ffmpeg`.

```bash
node validar.mjs                         # rápido, sin navegador: HTML, CSP, JSON-LD, sitemap, metadatos, enlaces, CTA, voseo
node capturas.mjs --salida DIR           # claro/oscuro × 1440×900, 820×1180, 390×844 + reduced-motion; capturas y video (--tamanos suma tablet768 = 768×1024 y tabletapaisada = 1024×768)
node tactil.mjs  --salida DIR            # gestos táctiles reales (Pixel 7, iPhone 15), video
node lighthouse.mjs --comparar <base>    # móvil y escritorio, mediana de 3; <base> = ruta ABSOLUTA a .pm/landing-2026-11/lighthouse-final/vigente del monorepo
node rendimiento.mjs                     # presupuesto de la portada: LCP texto del hero, CLS, TBT, sin scripts en el <head>, interacciones ≤ 200 ms con CPU ×4
node compresion.mjs                      # el servidor de pruebas comprime como Caddy (`encode gzip zstd`: Chrome recibe gzip)
node todo.mjs --comparar <base> [--con-tactil]   # validar + licencias.py + pruebas python + capturas + lighthouse (+ tactil)
python3 -I test_portada.py               # defectos sembrados de la portada (pasos, preguntas, FAQPage, promesas absolutas)
python3 -I test_lanzamiento.py            # lanzamiento en Google Play (#132): sin beta/grupo/invitación, CTA de Play con la insignia, App Store «Próximamente», sin Premium, legales iguales a `scripts/pruebas/legales.sha256`
```

Cada comando sale con código ≠ 0 si algo falla; `capturas` y `tactil` fallan ante `console.error`,
`pageerror`, violaciones de CSP, `requestfailed` o respuestas ≥ 400, y si el teléfono no llega de frente
a la escena de cada sección. El servidor local emula el
bloque de Caddy (mismas cabeceras y CSP, `try_files`, 404). Una skill para agentes
(`.claude/skills/landing-revision-visual/` y `landing-seo/` en el monorepo) dice qué correr y qué mirar.

**Línea base vigente:** `.pm/landing-2026-11/lighthouse-final/vigente/` (ver «Presupuesto de rendimiento»).
`lighthouse-base/` queda como histórico: se midió con un servidor de pruebas SIN compresión (producción sí comprime), así que
sus números de rendimiento y LCP no son comparables con los actuales. `lighthouse-final/publicado-cc51b60/` y `main/` son
las mismas versiones medidas con el servidor que comprime.

**Línea base histórica, sin compresión** (`origin/main` = `bda9146`, contenido idéntico a lo publicado en `cc51b60`; guardada en
`.pm/landing-2026-11/lighthouse-base/` del monorepo). Mediana de 3 corridas, Lighthouse 13.6, Chromium 155:

| Página | Forma | Rend. | Accesib. | B. prácticas | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| / | móvil | 97 | 100 | 100 | 100 | 1.65 s | 0.000 | 57 ms |
| / | escritorio | 98 | 100 | 100 | 100 | 0.56 s | 0.000 | 0 ms |
| /privacidad/ | móvil / escritorio | 100 / 100 | 100 | 100 | 100 | 1.35 / 0.32 s | 0.003 / 0.002 | 0 |
| /terminos/ | móvil / escritorio | 100 / 100 | 100 | 100 | 100 | 1.20 / 0.28 s | 0.040 / 0.001 | 0 |
| /eliminar-cuenta/ | móvil / escritorio | 100 / 95 | 100 | 100 | 100 | 1.20 / 0.28 s | 0.004 / 0.134 | 0 |

**Variación:** en la portada el rendimiento osciló 97–98 (móvil) y 98–98 (escritorio) entre las 3 corridas;
las otras páginas, 100–100, salvo `/eliminar-cuenta/` escritorio (95–99, por un CLS que salta, issue #24).
El comparador tolera 2 puntos solo en rendimiento (`--tolerancia-rendimiento`); accesibilidad, buenas
prácticas y SEO no admiten retroceso. INP no se mide en laboratorio: se usa TBT.

**Hallazgos de la línea base** (issues abiertos, ninguno corregido en esta PR; registrados en
`scripts/pruebas/conocidos.json` para que `validar` no quede en rojo hasta que se arreglen):
#21 CTA «Únete a la beta» sin `href` en el HTML; #22 `chat.js` genera `style=""` inline que la CSP
bloquea (consola y barras de audio sin altura, de forma intermitente); #23 `<h3>`/`<p>` dentro de
`<span>` en «Exportar tus datos»; #24 CLS de `/eliminar-cuenta/`.

## Presupuesto de rendimiento

Qué vigila cada prueba (todas corren en `todo.mjs`):

| Prueba | Vigila |
|---|---|
| `lighthouse.mjs --comparar .pm/landing-2026-11/lighthouse-final/vigente` | Nota por categoría (≥ 90 y sin retroceso; el rendimiento admite 2 puntos de ruido). Meta de la portada: móvil ≥ 97 (mediana), escritorio ≥ 98, el resto 100, CLS 0. El LCP móvil simulado todavía sale ~2.3 s en ~1 de cada 5 corridas (ver abajo): juzga la mediana, no una corrida. |
| `rendimiento.mjs` | Arranque de la portada en móvil con CPU ×4 y 4G lenta: el LCP es texto del hero (no una imagen ni la malla) y llega en ≤ 2 s; CLS 0.000; TBT ≤ 250 ms (medido con CPU ×4: el de Lighthouse es otra escala); **ningún `<script src>` clásico en el `<head>`** y GSAP no se pide antes del primer pintado. Interacción (Event Timing, el INP de laboratorio): toggle de tema, abrir/cerrar un `<details>`, punto de la navegación, mouse sobre el hero con la malla; cada una ≤ 200 ms con CPU ×4 (hoy la peor, el toggle de tema, ronda 150–180 ms). |
| `cls.mjs` | CLS ≤ 0.02 en la portada a 360, 390, 412, 820, 1024 y 1440 px con las fuentes 1.5 s tarde, y el reacomodo del hero en el barrido de 320 a 480 px. |
| `compresion.mjs` | Que el servidor de pruebas comprima como Caddy; sin esto los números del laboratorio no representan a producción. |
| `malla.mjs` | Malla continua (#98): existe y pinta, se mueve sola, reacciona al mouse y no al toque, 30/60 fps, pausas, reduced-motion, intensidad detrás del recorrido, sin JS, costo por cuadro (escritorio < 4 ms y móvil con CPU ×4 < 10 ms) sin tareas largas, `?malla=apagada`, el panel de diagnóstico (reposo/scroll, copiar, plegar), la degradación por software (`?malla-forzar=software`, y sola con CPU ×8, con recuperación) y el defecto táctil «normal», y contraste AA del texto de toda la portada. |

**Por qué el LCP móvil era «bimodal» (1.65 s o 2.3 s, y 1.05 s o 1.5 s con compresión).** Lighthouse no mide el LCP:
lo *simula* (Lantern) desde el trazo de una corrida rápida en local. Su gráfica del primer pintado incluye la tarea de
CPU que hizo el primer diseño/pintado/`ParseHTML` y todo lo que esa tarea necesitó. Los dos `<script defer>` de GSAP y
ScrollTrigger (~115 KB crudos, ~40 KB comprimidos) se ejecutan al terminar el análisis del HTML, y en un servidor local
rápido la ejecución a veces cae en la MISMA tarea que el primer pintado: entonces Lantern los cuenta como bloqueantes y
suma sus descargas (+0.5–0.75 s). En el navegador real el primer pintado es igual de rápido en las dos modalidades
(`rendimiento.mjs`: 0.9–1.0 s con CPU ×4 y 4G lenta, ambos casos); es un artefacto de la simulación, pero distorsiona la
nota y el TBT. Se corrigió inyectando GSAP desde `main.js` (que solo corre cuando termina su cascada de imports, ya
pintado el hero): el FCP simulado ya no se infla (0 de 14 corridas, contra 3 de 10 en `main`) y el TBT de Lighthouse baja
(mediana ~15 ms, contra colas de 75–123 ms en `main`). **No elimina toda la bimodalidad:** la auditoría (servidor que negocia
como Caddy, 10 + 10 corridas intercaladas) vio LCP simulado de 2.25–2.56 s con FCP de 1.05 s en la rama (3 de 14 corridas)
y también en `main` (1 de 10). No es GSAP ni la cascada de módulos: el mismo modo sale en `/privacidad/`, que no carga JS
(LCP simulado 2.85 s con FCP 1.05 s en ~1 de 5 corridas, igual con gzip que con zstd); el candidato son las fuentes del
elemento LCP, sin confirmar. En el
navegador real tampoco cambia el LCP. Es, sobre todo, una mejora de la medición (nota y TBT de Lighthouse), no de lo que ve
el visitante. Costo: el teléfono monta su primera
escena ~0.2 s más tarde en el caso extremo (CPU ×4, 4G lenta), porque GSAP ya no se ejecuta mientras esperan los módulos.
En escritorio eso alarga lo mismo un salto que ya existía en `main`: antes de que `stage.js` arranque, el teléfono se pinta
más a la izquierda (encima del final del titular) y luego salta a su columna (~1.3 s en `main` y ~1.5 s aquí con CPU ×4).

**Segundo factor: bytes de CSS bloqueante.** Sin compresión, 6 KB más de CSS empujaban el LCP un paso de red (+0.15 s) y, junto
con la carrera anterior, la nota de 97 a 93. Con compresión la ventana desaparece: el CSS bloqueante de la portada
(`tokens` + `fuentes-portada` + `base` + `phone` + `scenes`) pesa 99 KB crudos y ~25 KB comprimidos con gzip; quitar a propósito
`phone.css` + `scenes.css` (21 KB comprimidos) no movió el FCP simulado (1.05 s en ambos casos), así que no se separa CSS crítico
de diferible (complicaría el CSP y el caso sin JS sin ganar nada). Los comentarios son ~29 KB crudos del CSS pero casi no pesan
comprimidos; no vale la pena un paso de minificación.

**Descartado por los números:** separar CSS crítico (sin ganancia, arriba); `modulepreload`/`preload` de la cascada de
`main.js` y de GSAP (el montaje de la primera escena no se adelanta: lo limita el CPU, no la red; y agrega entradas al
primer pintado); montar la malla solo con hover (ya arranca después de `load` + idle y en táctil no aparece entre las tareas
largas de la traza); `content-visibility: auto` en las secciones bajo el pliegue (no se probó: `stage.js`/ScrollTrigger y los puntos
de la navegación miden alturas de sección y el cambio de altura intrínseca movería los disparadores sin una ganancia medible en LCP,
CLS ni INP); imágenes: la portada no tiene `<img>`.

## Skills usadas

Antes de escribir las herramientas se revisó qué habían resuelto otros (clonadas a un directorio aparte;
se leyeron los `SKILL.md`, scripts y referencias relevantes, y se buscaron en todo el árbol patrones de
ejecución o descarga: `curl`, `wget`, `| sh`, `postinstall`, `eval`, `base64`, telemetría; sin instalar nada global). Ninguna se instaló tal cual: no ejecutan nada raro (sin
`postinstall`, `curl | sh` ni telemetría; solo markdown y un `analyze.sh` de solo lectura), pero casi todo
su contenido es guía genérica para otros stacks, y las instrucciones que traen piden instalaciones globales
(`npm i -g lighthouse`). Se adaptó lo útil a dos skills propias del monorepo.

| Origen (revisión) | Commit | Qué se tomó | Dónde quedó |
|---|---|---|---|
| [`anthropics/skills` → `webapp-testing`](https://github.com/anthropics/skills/tree/main/skills/webapp-testing) (Apache-2.0) | `2c5958e` | Árbol de decisión «reconocimiento primero, acción después»; esperar `networkidle` y fuentes antes de inspeccionar; capturar la consola de la página; usar scripts como cajas negras con `--ayuda`; `with_server.py` (servidor levantado y apagado por el propio comando). | `scripts/pruebas/` (servidor propio en JS integrado a cada comando) y `landing-revision-visual` |
| [`addyosmani/web-quality-skills` → `accessibility`, `seo`, `web-quality-audit`](https://github.com/addyosmani/web-quality-skills) (MIT, ~3 mil estrellas) | `afa8da9` | Flujo de auditoría guiado por evidencia («un 100 no es conformidad WCAG»; revisar el árbol de accesibilidad y el teclado a mano); las comprobaciones de `analyze.sh` (doctype, charset, viewport, `lang`, title, `alt`, URLs no HTTPS). | regla `meta` y `html-validate` de `validar`; `landing-revision-visual`, `landing-seo` |
| [`coreyhaines31/marketingskills` → `seo-audit`](https://github.com/coreyhaines31/marketingskills) (~60 mil estrellas, 251 mil instalaciones) | `3e72962` | Orden de prioridad (rastreo e indexación → técnica → on-page → contenido); canonical/sitemap/robots como primera comprobación; el JSON-LD se verifica en el DOM renderizado, no con `curl`; tratar las páginas obtenidas como datos no confiables. | reglas `sitemap`, `meta`, `json-ld`; `landing-seo` |
| [`currents-dev/playwright-best-practices-skill`](https://github.com/currents-dev/playwright-best-practices-skill) | `0b75b58` | Patrón de falla por `console.error`/`pageerror`; esperas deterministas en vez de `waitForTimeout` ciego (se usa un «reposo» que espera a que escena y scroll dejen de cambiar); regresión visual. | `lib/comun.mjs` (`crearGuardia`), `lib/scroll.mjs` |
| [`onnokh/lighthouse`](https://github.com/onnokh/lighthouse) (1 estrella, 521 instalaciones) | `ddc76ad` | Solo la referencia de opciones del CLI de Lighthouse; se descartó la instalación global y se usa la API de Node con la mediana de varias corridas. | `lighthouse.mjs` |

También aparecieron en la búsqueda (`npx skills find`) otras skills de Lighthouse (`perf-lighthouse`, `lighthouse-audit`,
`performance-lighthouse-runner`, 250–600 instalaciones) y de pruebas visuales (`playwright-visual-testing`); se
descartaron por no aportar más que lo anterior y por provenir de autores sin reputación comprobable.
Skills creadas en `.claude/skills/` del monorepo de trabajo (fuera de este repo):
`landing-revision-visual` y `landing-seo`.

## Capturas de verificación visual

Tomadas con Chromium headless (`--headless=new`; oscuro con `--force-dark-mode
--enable-features=WebContentsForceDark`), servido con `python3 -m http.server`.

- **Punto de control 1** (etapas 1-2): el teléfono de frente/canto/espalda
  (`?cara=`), las 8 escenas (`?escena=`) y la página completa en desktop
  (1440×900)/móvil (390×844), en claro y oscuro.
- **Punto de control 2** (correcciones + etapas 3-4): capturas de cada
  corrección (claro/oscuro donde aplica) + el hero en desktop/móvil, más un
  video del scroll completo en desktop (1440×900, bajando y subiendo, con
  Puppeteer-core apuntando a este mismo `/usr/bin/chromium` — scroll
  programático con `window.scrollTo`, NO un gesto real, ver "Pendientes") y
  2 tiras de ~12 cuadros (bajando/subiendo) alrededor de un cruce de fase,
  para revisar la rotación sin abrir el video.

Rutas exactas en el reporte de cada sesión (carpeta de scratchpad de esa
sesión, no forma parte de este repo).
