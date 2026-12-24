// Genera assets/luz/estudio.bin con el Chromium de scripts/pruebas:  npm run luz
import fs from "node:fs";
import zlib from "node:zlib";
import { build } from "esbuild";
import { lanzarChromium } from "../pruebas/lib/comun.mjs";

const r = await build({ entryPoints: ["estudio.js"], bundle: true, write: false, format: "iife" });
const LADO = 64; // igual que REFLEJOS en telefono3d.js
const navegador = await lanzarChromium();
const pagina = await navegador.newPage();
await pagina.addScriptTag({ content: r.outputFiles[0].text });
const { niveles, max, datos } = await pagina.evaluate((l) => window.generar(l), LADO);
await navegador.close();
if (niveles !== 4) throw new Error(`niveles inesperados (${niveles}): actualiza REFLEJOS en telefono3d.js`);
const gz = zlib.gzipSync(Buffer.from(datos, "base64"), { level: 9 });
fs.mkdirSync("../../assets/luz", { recursive: true });
fs.writeFileSync("../../assets/luz/estudio.bin", gz);
console.log(`assets/luz/estudio.bin: ${LADO} px por cara, ${niveles} niveles, ${(gz.length / 1024).toFixed(1)} KB (brillo máx. ${max.toFixed(1)})`);
