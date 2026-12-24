// Estudio de luz del teléfono 3D: se calcula UNA vez aquí y el sitio solo descarga el resultado (assets/luz/estudio.bin).
import { BoxGeometry, Color, DataUtils, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, WebGLRenderer } from "three";

/** Estudio de luz: cajas difusas alrededor. Al girar, sus reflejos recorren el metal y el vidrio. */
function crearEstudio(renderer, lado) {
  const s = new Scene();
  const caja = (w, h, d, x, y, z, i, color = "#ffffff") => {
    const c = new Color(color).multiplyScalar(i);
    const malla = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: c }));
    malla.position.set(x, y, z);
    s.add(malla);
  };
  const fondo = new Mesh(new BoxGeometry(24, 24, 24), new MeshBasicMaterial({ color: new Color("#8f8c98").multiplyScalar(0.55), side: 1 }));
  s.add(fondo);
  caja(10, 0.2, 8, 0, 11, 2, 7); // techo
  caja(0.2, 14, 3.2, -11, 1, 4, 9, "#fff6ea"); // tira izquierda, cálida
  caja(0.2, 14, 2.2, 11, 1, 3, 8, "#eeeaff"); // tira derecha, lila
  caja(5, 9, 0.2, -5, 2, 11.5, 2.6); // ventana de enfrente
  caja(1.2, 12, 0.2, 7, 0, 11.5, 5);
  caja(16, 0.2, 16, 0, -11.5, 0, 0.25, "#6c5ce0"); // piso con un toque del acento
  const pmrem = new PMREMGenerator(renderer);
  pmrem._setSize = () => (pmrem._cubeSize = lado); // three no baja de 256 por cara; para un teléfono basta mucho menos
  const destino = pmrem.fromScene(s, 0, 0.1, 100);
  pmrem.dispose();
  s.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  return destino;
}

/**
 * Lee todos los niveles del cubo y los devuelve como RGBA de media precisión (base64), nivel por nivel y cara por cara.
 * Van en espejo en X: three voltea ese eje al leer un cubo que no salió de un render.
 */
window.generar = (lado) => {
  const renderer = new WebGLRenderer();
  const gl = renderer.getContext();
  const destino = crearEstudio(renderer, lado);
  const niveles = destino.texture.mipmaps.length;
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
  const partes = [];
  let max = 0;
  for (let n = 0; n < niveles; n++) {
    const l = lado >> n;
    for (const cara of [1, 0, 2, 3, 4, 5]) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + cara, renderer.properties.get(destino.texture).__webglTexture, n);
      const px = new Float32Array(l * l * 4);
      gl.readPixels(0, 0, l, l, gl.RGBA, gl.FLOAT, px);
      if (gl.getError() || gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error(`no se pudo leer el nivel ${n}`);
      const sal = new Uint16Array(l * l * 4);
      for (let y = 0; y < l; y++)
        for (let x = 0; x < l; x++)
          for (let c = 0; c < 4; c++) {
            const v = c === 3 ? 1 : px[(y * l + (l - 1 - x)) * 4 + c];
            max = Math.max(max, v);
            // Se quitan 3 de los 10 bits de mantisa: no se nota y comprime mucho mejor.
            sal[(y * l + x) * 4 + c] = (DataUtils.toHalfFloat(v) + 4) & ~7;
          }
      partes.push(new Uint8Array(sal.buffer));
    }
  }
  let t = "";
  for (const b of partes) for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192));
  return { niveles, max, datos: btoa(t) };
};
