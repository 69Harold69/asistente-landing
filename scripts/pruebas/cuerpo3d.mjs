#!/usr/bin/env node
/*
  cuerpo3d: el teléfono WebGL (assets/js/telefono3d.js) y su respaldo. Siempre usa la GPU de la máquina; sin GPU falla.
    - llega el cuerpo 3D, y con ahorro de datos ni se descarga;
    - contexto perdido a media carga (varios instantes): queda el teléfono de CSS, sin lienzo visible;
    - perdido ya montado: cae al de CSS; restaurado con otro tamaño de ventana: vuelve con la perspectiva correcta;
    - «reducir movimiento» en móvil: el teléfono no gira al recorrer la página.
  Uso: node cuerpo3d.mjs
*/
process.env.YARUKI_GPU = "1";
const { iniciarServidor } = await import("./lib/servidor.mjs");
const { lanzarChromium, dormir, scriptInicial } = await import("./lib/comun.mjs");

const srv = await iniciarServidor();
const navegador = await lanzarChromium();
const fallas = [];
const ok = (cond, msg) => {
  console.log(`  ${cond ? "ok " : "FALLA"} ${msg}`);
  if (!cond) fallas.push(msg);
};
const ganchos = ({ perderA, ahorro }) => {
  if (ahorro) Object.defineProperty(navigator, "connection", { value: { saveData: true } });
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (tipo, ...resto) {
    const c = original.call(this, tipo, ...resto);
    if (tipo === "webgl2" && c && !window.__perder) {
      window.__perder = c.getExtension("WEBGL_lose_context");
      if (perderA !== undefined) setTimeout(() => window.__perder.loseContext(), perderA);
    }
    return c;
  };
};
const estado = (page) =>
  page.evaluate(() => {
    const esc = document.getElementById("escenario-3d");
    const l = document.querySelector(".phone-lienzo");
    return { cuerpo: document.getElementById("telefono").dataset.cuerpo ?? null, visible: !!l && getComputedStyle(l).display !== "none", ancho: document.getElementById("telefono").offsetWidth, persp: parseFloat(getComputedStyle(esc).perspective), lienzo: l?.clientWidth ?? 0, pixeles: l?.width ?? 0 };
  });
async function abrir(opciones = {}, contexto = {}) {
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 800 }, ...contexto });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => fallas.push(`pageerror: ${e.message}`));
  await page.addInitScript(scriptInicial({ tema: "light" }));
  await page.addInitScript(ganchos, opciones);
  await page.goto(srv.url + "/", { waitUntil: "load" });
  return { ctx, page };
}
const llega = (page) => page.waitForFunction(() => document.getElementById("telefono").dataset.cuerpo === "3d", null, { timeout: 15000 }).then(() => true, () => false);

async function perdidaYRegreso() {
  const { ctx, page } = await abrir();
  ok(await llega(page), "llega el cuerpo 3D");
  await page.evaluate(() => window.__perder.loseContext());
  await dormir(600);
  let e = await estado(page);
  ok(!e.cuerpo && !e.visible, `contexto perdido ya montado: queda el de CSS (${JSON.stringify(e)})`);
  await page.setViewportSize({ width: 800, height: 1100 });
  await dormir(600);
  await page.evaluate(() => window.__perder.restoreContext());
  ok(await llega(page), "contexto restaurado: vuelve el cuerpo 3D");
  await dormir(1300);
  e = await estado(page);
  ok(Math.abs(e.persp - e.ancho * 4.2) < 2 && e.visible, `restaurado a 800 px: perspectiva de móvil (${e.persp} px para ${e.ancho} px)`);
  // El cuadro tras restaurar debe ser el mismo que después de forzar otra medida.
  const foto = () => page.locator(".phone-lienzo").evaluate((l) => (window.dispatchEvent(new Event("resize")), l.width));
  ok((await foto()) === e.pixeles, "el lienzo quedó del tamaño correcto");
  await ctx.close();
}
async function perdidaAlCargar(ms) {
  const { ctx, page } = await abrir({ perderA: ms });
  await dormir(4500);
  const e = await estado(page);
  const hubo = await page.evaluate(() => !!window.__perder);
  ok(hubo && !e.cuerpo && !e.visible, `contexto perdido ${ms} ms después de crearse: queda el de CSS (${JSON.stringify(e)})`);
  await ctx.close();
}
async function ahorroDeDatos() {
  const { ctx, page } = await abrir({ ahorro: true });
  await dormir(3500);
  const pedidos = await page.evaluate(() => performance.getEntriesByType("resource").filter((r) => /telefono3d|three-|estudio\.bin/.test(r.name)).length);
  ok(pedidos === 0 && !(await estado(page)).cuerpo, `ahorro de datos: no se descarga nada del 3D (${pedidos} pedidos)`);
  await ctx.close();
}
async function reducido() {
  const { ctx, page } = await abrir({}, { viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  ok(await llega(page), "«reducir movimiento» en móvil: llega el cuerpo 3D");
  await dormir(500);
  const angulos = await page.evaluate(async () => {
    const v = new Set();
    for (let y = 0; y < document.documentElement.scrollHeight; y += 40) {
      scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      v.add(document.getElementById("telefono").style.getPropertyValue("--rotacion-y"));
    }
    return [...v];
  });
  ok(angulos.length === 1, `«reducir movimiento» en móvil: el teléfono no gira con el scroll (${angulos.join(", ")})`);
  await ctx.close();
}

try {
  await perdidaYRegreso();
  await Promise.all([0, 60, 150, 400].map(perdidaAlCargar));
  await Promise.all([ahorroDeDatos(), reducido()]);
} finally {
  await navegador.close();
  await srv.cerrar();
}
if (fallas.length) {
  console.error(`cuerpo3d: ${fallas.length} FALLA(S)\n  ${fallas.join("\n  ")}`);
  process.exit(1);
}
console.log("cuerpo3d: OK");
