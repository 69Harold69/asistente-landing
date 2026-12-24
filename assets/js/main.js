import {
  inicializarTema,
  sincronizarToggle,
  temaEfectivo,
  opuestoDe,
  fijarTema,
  guardarTema,
  transicionarTema,
} from "./theme.js?v=3ecff9b0b6";
import { mostrarDemoDeTemaSiCorresponde, cancelarDemo } from "./theme-demo.js?v=3ecff9b0b6";
import { inicializarEscenario } from "./stage.js?v=3ecff9b0b6";
import { inicializarTilt } from "./tilt.js?v=3ecff9b0b6";
import { inicializarReveals } from "./revelar.js?v=3ecff9b0b6";
import { inicializarProgreso } from "./progreso.js?v=3ecff9b0b6";
import { inicializarMagneticos } from "./magnetico.js?v=3ecff9b0b6";
import { inicializarNavRecorrido } from "./nav-recorrido.js?v=3ecff9b0b6";
import { inicializarMalla } from "./malla.js?v=3ecff9b0b6";
import { inicializarIman } from "./iman.js?v=3ecff9b0b6";

/**
 * GSAP y ScrollTrigger se inyectan desde aquí, en orden (`async = false`), y no van como `<script defer>`
 * (ni `async`) en el <head>. Un script clásico cuyo código se ejecuta junto al primer pintado (el `defer`
 * corre en la misma tarea que el final del análisis del HTML; un `async`, si llega en ese momento) se
 * funde con ella en el modelo de Lighthouse (Lantern), que lo cuenta como bloqueante del primer pintado
 * y le suma sus ~115 KB de transferencia: el LCP móvil saltaba de 1.65 s a 2.3 s según una carrera de
 * milisegundos. Desde un módulo, que solo corre cuando termina su cascada de imports (después del primer
 * pintado), no hay carrera. Cuesta ~0.2 s más (CPU ×4, 4G lenta) hasta que el teléfono monta su primera
 * escena; el texto del hero no espera a nada de esto. Si uno falla, sigue: `inicializarEscenario` cae al
 * cierre estático sin GSAP. La versión `?v=` es la de este módulo (la reescribe `versionar.py` en el HTML).
 */
function cargarVendor(archivos) {
  const version = new URL(import.meta.url).search;
  return new Promise((resolver) => {
    archivos.forEach((archivo, i) => {
      const script = document.createElement("script");
      script.src = new URL(`./vendor/${archivo}`, import.meta.url).pathname + version;
      script.async = false;
      script.addEventListener("load", () => i === archivos.length - 1 && resolver(), { once: true });
      script.addEventListener("error", resolver, { once: true });
      document.head.append(script);
    });
  });
}

/*
  Yaruki — punto de entrada de `index.html`. Sin framework, sin bundler:
  este archivo se carga con `<script type="module" src="assets/js/main.js">`,
  permitido por la CSP (`script-src 'self'`) porque es un archivo propio, no
  un script inline. Los módulos (`theme.js`, `stage.js`, `scenes/*.js`) se
  resuelven como imports ES nativos, sin paso de build.
*/

inicializarTema();

/*
  Toggle sol/luna: el mismo revelado circular que la demo. El primer clic
  cancela la demo si sigue en curso, y decide sobre el tema que se veía
  ANTES de la demo — quien toca el botón mientras se lee "Prueba el modo
  oscuro" se queda en oscuro.
*/
const botonesTema = document.querySelectorAll("[data-theme-toggle]");
botonesTema.forEach((boton) => {
  boton.addEventListener("click", () => {
    const previa = cancelarDemo();
    const siguiente = opuestoDe(previa ? previa.temaAntes : temaEfectivo());
    guardarTema(siguiente);
    if (temaEfectivo() === siguiente) {
      fijarTema(siguiente);
      return;
    }
    transicionarTema(() => fijarTema(siguiente), { origen: boton, modo: "revelar" });
  });
});
sincronizarToggle(botonesTema);
mostrarDemoDeTemaSiCorresponde(botonesTema[0]);

await cargarVendor(["gsap.min.js", "ScrollTrigger.min.js"]);
const escenario = inicializarEscenario();
inicializarTilt();
// La malla (un canvas fijo para toda la portada) arranca sola tras `load` + idle: nunca retrasa el titular (LCP).
// Las fases del recorrido bajan su intensidad mientras ocupan la pantalla (`--malla-recorrido`, tokens.css).
inicializarMalla([...document.querySelectorAll('.secciones > section[id^="fase-"]')]);
// Diagnóstico de la malla para medirla en un teléfono real (`?malla-diagnostico=1`): sin el parámetro no se descarga.
if (new URLSearchParams(location.search).has("malla-diagnostico")) {
  import(`./malla-diagnostico.js${new URL(import.meta.url).search}`).then((m) => m.iniciarDiagnostico()).catch(() => {});
}

/*
  Insignia «Descargar en Google Play»: ya es un enlace real en el HTML (`href` a la ficha
  pública de la app), así que aquí no hay nada que activar. El `href` vive
  SOLO en el HTML (README, sección "BRAND_NAME y el enlace de Google Play").
*/
inicializarReveals(escenario);
inicializarProgreso();
// Los magnéticos sólo toman los CTA activos (`.button--primary`).
inicializarMagneticos();
inicializarNavRecorrido(escenario);
// Imán de lectura en móvil táctil (#122): solo con la coreografía armada (no en el modo de inspección `?escena=`).
if (escenario) inicializarIman();

/*
  Cuerpo 3D del teléfono (telefono3d.js + three.js, ~130 KB comprimidos): se descarga después de `load` y con la página
  desocupada, para no competir con el titular. Mientras llega (o si no hay WebGL 2, falla o el visitante ahorra datos) se
  ve el teléfono de CSS.
*/
if (!navigator.connection?.saveData) {
  const cargar = () => {
    const lienzo = document.createElement("canvas");
    // Sin GPU (WebGL por software) cada cuadro trabaría la página: se queda el teléfono de CSS y no se descarga nada.
    const gl = lienzo.getContext("webgl2", { failIfMajorPerformanceCaveat: true, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) return;
    // Chrome no siempre respeta `failIfMajorPerformanceCaveat`: se revisa también el nombre del dibujante.
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))) {
      gl.getExtension("WEBGL_lose_context")?.loseContext(); // libera la memoria ya
      return;
    }
    import("./telefono3d.js?v=3ecff9b0b6").then((m) => m.iniciarTelefono3d(lienzo, gl)).catch(() => {});
  };
  const alDesocuparse = () => ("requestIdleCallback" in window ? requestIdleCallback(cargar, { timeout: 2500 }) : setTimeout(cargar, 300));
  // En móvil el teléfono arranca abajo del titular: empieza con el primer toque o scroll, o 1.5 s después de cargar.
  const programar = () => {
    if (window.innerWidth >= 1000) return alDesocuparse();
    const avisos = ["scroll", "touchstart", "pointerdown"];
    const ya = () => {
      clearTimeout(reloj);
      for (const a of avisos) removeEventListener(a, ya);
      alDesocuparse();
    };
    const reloj = setTimeout(ya, 1500);
    for (const a of avisos) addEventListener(a, ya, { passive: true });
  };
  if (document.readyState === "complete") programar();
  else window.addEventListener("load", programar, { once: true });
}
