import {
  BoxGeometry,
  BufferGeometry,
  CompressedCubeTexture,
  CylinderGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  RGBAFormat,
  Scene,
  WebGLRenderer,
} from "./vendor/three-telefono.min.js?v=804f26f0c2";

/**
 * Cuerpo 3D del teléfono (WebGL): marco de metal, vidrios, botones, puerto y cámaras con volumen y luz reales.
 *
 * La PANTALLA sigue siendo el HTML de siempre (escenas vivas, tema, textos nítidos): va encima del canvas con
 * `transform` de CSS. Para que las dos cosas sean un solo objeto, la cámara de WebGL se construye con las mismas
 * perspectivas de phone.css (`.escenario-3d` + la extra de `.phone-tilt`) y el modelo toma los mismos ángulos.
 *
 * No hay bucle propio: un MutationObserver mira las variables que ya escriben stage.js y tilt.js. Su aviso es una
 * microtarea, así que el canvas se pinta en el MISMO cuadro que el HTML; en reposo el costo es cero.
 *
 * Medidas del modelo en anchos de teléfono (W = 1). Se carga después de `load`; si no hay WebGL 2, falla la carga o se
 * pierde el contexto, queda el teléfono de CSS (phone.css, sin `data-cuerpo`).
 */
const ALTO = 19.5 / 9;
const GROSOR = 0.105; // el mismo valor que `--phone-depth` con `data-cuerpo="3d"` (phone.css)
const RADIO = 0.149;
// Tamaño del canvas en teléfonos: deja aire para el giro y la perspectiva (phone.css, `.phone-lienzo`).
const MARGEN = { x: 1.7, y: 1.24 };
const DPR_MAX = 2;
const DPR_MAX_CHICO = 3; // en móvil el teléfono mide ~150 px: más nítido y aun así son pocos píxeles
const REFLEJOS = { lado: 64, niveles: 4 }; // assets/luz/estudio.bin
const PI = Math.PI;

const TEMAS = {
  claro: { marco: "#cbbfae", espalda: "#f3ede4", modulo: "#e2d9cc", luz: 1.0 },
  oscuro: { marco: "#77728c", espalda: "#2a2740", modulo: "#38344f", luz: 0.9 },
};

/** Contorno de rectángulo redondeado: centro de cada arco y dirección hacia afuera (sirve para cualquier inset). */
function contorno(w, h, r, pasos = 20) {
  const puntos = [];
  const esquinas = [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]];
  for (const [sx, sy, cuarto] of esquinas) {
    for (let i = 0; i <= pasos; i++) {
      const a = (cuarto + i / pasos) * (PI / 2);
      puntos.push({ cx: sx * (w / 2 - r), cy: sy * (h / 2 - r), dx: Math.cos(a), dy: Math.sin(a) });
    }
  }
  return puntos;
}

/**
 * Sólido que recorre el contorno con un perfil de puntos {i: cuánto entra, z, n: ángulo de la normal (90° = +Z)},
 * de atrás hacia adelante, con tapas opcionales.
 */
function solido(w, h, r, perfil, { tapaFrente = true, tapaAtras = false, pasos } = {}) {
  const c = contorno(w, h, r, pasos);
  const pos = [];
  const nor = [];
  const idx = [];
  for (const p of perfil) {
    const co = Math.cos(p.n);
    const se = Math.sin(p.n);
    for (const q of c) {
      pos.push(q.cx + q.dx * (r - p.i), q.cy + q.dy * (r - p.i), p.z);
      nor.push(q.dx * co, q.dy * co, se);
    }
  }
  const n = c.length;
  for (let k = 0; k < perfil.length - 1; k++) {
    for (let j = 0; j < n; j++) {
      const a = k * n + j;
      const b = k * n + ((j + 1) % n);
      idx.push(a, b, b + n, a, b + n, a + n);
    }
  }
  const tapa = (p, signo) => {
    const base = pos.length / 3;
    pos.push(0, 0, p.z);
    nor.push(0, 0, signo);
    for (const q of c) {
      pos.push(q.cx + q.dx * (r - p.i), q.cy + q.dy * (r - p.i), p.z);
      nor.push(0, 0, signo);
    }
    for (let j = 0; j < n; j++) {
      const a = base + 1 + j;
      const b = base + 1 + ((j + 1) % n);
      if (signo > 0) idx.push(base, a, b);
      else idx.push(base, b, a);
    }
  };
  if (tapaFrente) tapa(perfil[perfil.length - 1], 1);
  if (tapaAtras) tapa(perfil[0], -1);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** Perfil con el borde delantero redondeado (radio `b`), desde `z0` hasta `z1`. */
function perfilRedondo(z0, z1, b, inset = 0, pasos = 8) {
  const p = [{ i: inset, z: z0, n: 0 }];
  for (let k = 0; k <= pasos; k++) {
    const a = (k / pasos) * (PI / 2);
    p.push({ i: inset + b * (1 - Math.cos(a)), z: z1 - b + b * Math.sin(a), n: a });
  }
  return p;
}

/** Marco: costado apenas abombado y dos cantos redondeados que bajan hacia los vidrios. */
function perfilMarco() {
  const b = 0.03;
  // Un poco más abajo que los vidrios: sus tapas no comparten plano (si no, parpadean entre sí).
  const m = GROSOR / 2 - 0.006;
  const p = [];
  for (let k = 0; k <= 10; k++) {
    const a = -PI / 2 + (k / 10) * (PI / 2);
    p.push({ i: b * (1 - Math.cos(a)), z: -m + b + b * Math.sin(a), n: a });
  }
  for (let k = 0; k <= 10; k++) {
    const a = (k / 10) * (PI / 2);
    p.push({ i: b * (1 - Math.cos(a)), z: m - b + b * Math.sin(a), n: a });
  }
  return p;
}

function construirModelo() {
  // Todos con `clearcoat`: así comparten un solo programa y solo se compila uno.
  const mat = {
    marco: new MeshPhysicalMaterial({ metalness: 1, roughness: 0.27, clearcoat: 0.25, clearcoatRoughness: 0.3 }),
    vidrio: new MeshPhysicalMaterial({ color: "#08080b", metalness: 0, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.2 }),
    espalda: new MeshPhysicalMaterial({ metalness: 0, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.22 }),
    modulo: new MeshPhysicalMaterial({ metalness: 0.15, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }),
    lente: new MeshPhysicalMaterial({ color: "#050509", metalness: 0.2, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02 }),
    iris: new MeshPhysicalMaterial({ color: "#1d1a3a", metalness: 0.9, roughness: 0.18, clearcoat: 0.01 }),
    flash: new MeshPhysicalMaterial({ color: "#fff3d6", emissive: "#fbead1", emissiveIntensity: 0.25, roughness: 0.35, clearcoat: 0.01 }),
    hueco: new MeshPhysicalMaterial({ color: "#0b0a10", metalness: 0.3, roughness: 0.7, clearcoat: 0.01 }),
    antena: new MeshPhysicalMaterial({ metalness: 0.1, roughness: 0.6, clearcoat: 0.01 }),
  };
  const raiz = new Group();
  const m = GROSOR / 2;
  const poner = (geo, material, x = 0, y = 0, z = 0, padre = raiz) => {
    const malla = new Mesh(geo, material);
    malla.position.set(x, y, z);
    padre.add(malla);
    return malla;
  };

  poner(solido(1, ALTO, RADIO, perfilMarco(), { tapaFrente: true, tapaAtras: true, pasos: 28 }), mat.marco);

  // Vidrio de enfrente (el bisel negro que rodea la pantalla HTML) y el de atrás, los dos con la orilla curva.
  const orilla = 0.0135;
  const vidrio = solido(1 - 2 * orilla, ALTO - 2 * orilla, RADIO - orilla, perfilRedondo(m - 0.03, m, 0.01), { pasos: 28 });
  poner(vidrio, mat.vidrio);
  const atras = new Group();
  atras.rotation.y = PI;
  raiz.add(atras);
  poner(vidrio, mat.espalda, 0, 0, 0, atras);

  // Módulo de cámaras: el mismo lugar y proporción que tenía en la espalda de CSS (8 % / 8 % / 26 %).
  const lado = 0.29;
  const cam = new Group();
  cam.position.set(-0.5 + 0.075 + lado / 2, ALTO / 2 - 0.08 - lado / 2, m);
  atras.add(cam);
  const alto = 0.026;
  poner(solido(lado, lado, 0.08, perfilRedondo(-0.004, alto, 0.012)), mat.modulo, 0, 0, 0, cam);
  const disco = (radio, z0, z1, borde, material, x, y) => poner(solido(radio * 2, radio * 2, radio, perfilRedondo(z0, z1, borde)), material, x, y, 0, cam);
  for (const y of [0.066, -0.066]) {
    disco(0.056, alto - 0.002, alto + 0.014, 0.005, mat.marco, -0.056, y);
    disco(0.047, alto, alto + 0.0155, 0.004, mat.lente, -0.056, y);
    disco(0.024, alto, alto + 0.0162, 0.003, mat.iris, -0.056, y);
    disco(0.014, alto, alto + 0.0168, 0.004, mat.lente, -0.056, y);
  }
  disco(0.025, alto - 0.002, alto + 0.003, 0.002, mat.flash, 0.072, 0.066);
  disco(0.008, alto - 0.002, alto + 0.002, 0.001, mat.hueco, 0.072, -0.066);

  // Botones del costado derecho: encendido y volumen.
  const boton = (largo, y) => {
    const b = poner(solido(0.036, largo, 0.018, perfilRedondo(-0.01, 0.011, 0.005)), mat.marco, 0.5, y);
    b.rotation.y = PI / 2;
  };
  boton(0.17, 0.42);
  boton(0.34, 0.08);

  // Abajo: puerto USB-C y bocina. Arriba: micrófono.
  const abajo = new Group();
  abajo.position.set(0, -ALTO / 2, 0);
  abajo.rotation.x = PI / 2;
  raiz.add(abajo);
  poner(solido(0.128, 0.04, 0.0199, perfilRedondo(-0.004, 0.0008, 0.0004)), mat.hueco, 0, 0, 0, abajo);
  const agujero = new CylinderGeometry(0.0085, 0.0085, 0.0016, 16);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) poner(agujero, mat.hueco, s * (0.13 + k * 0.031), -ALTO / 2, 0);
  poner(agujero, mat.hueco, 0.16, ALTO / 2, 0);

  // Líneas de antena del marco.
  const tira = new BoxGeometry(1.0012, 0.009, GROSOR - 0.056);
  for (const y of [ALTO / 2 - 0.23, -ALTO / 2 + 0.23]) poner(tira, mat.antena, 0, y, 0);

  return { raiz, mat };
}

/**
 * Reflejos del estudio de luz, ya calculados (scripts/telefono3d/estudio.js los genera). Calcularlos en cada visita era lo
 * más pesado del arranque (~200-400 ms en un celular modesto). Es un cubo PMREM comprimido con gzip.
 */
async function cargarReflejos() {
  const url = new URL("../luz/estudio.bin", import.meta.url).pathname + new URL(import.meta.url).search;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`estudio.bin: ${r.status}`);
  const datos = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const caras = Array.from({ length: 6 }, () => ({ width: REFLEJOS.lado, height: REFLEJOS.lado, mipmaps: [] }));
  let pos = 0;
  for (let n = 0; n < REFLEJOS.niveles; n++) {
    const l = REFLEJOS.lado >> n;
    for (const cara of caras) {
      cara.mipmaps.push({ data: new Uint16Array(datos, pos, l * l * 4), width: l, height: l });
      pos += l * l * 8;
    }
  }
  // «Compressed» solo por la forma de pasar los niveles ya hechos; son RGBA de media precisión.
  const t = new CompressedCubeTexture(caras, RGBAFormat, HalfFloatType);
  t.isPMREMTexture = true;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

const numero = (estilo, nombre, defecto) => {
  const v = Number.parseFloat(estilo.getPropertyValue(nombre));
  return Number.isFinite(v) ? v : defecto;
};
const RAD = PI / 180;

/** Cede el hilo entre los pasos del arranque: cada uno es una tarea corta y la página sigue respondiendo. */
const respirar = () =>
  new Promise((listo) => ("requestIdleCallback" in window ? requestIdleCallback(listo, { timeout: 400 }) : setTimeout(listo, 30)));

/** Chrome no siempre respeta `failIfMajorPerformanceCaveat`: se revisa también el nombre del dibujante. */
function porSoftware(gl) {
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const nombre = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(nombre);
}

export async function iniciarTelefono3d() {
  const escenario = document.getElementById("escenario-3d");
  const envoltorio = document.getElementById("tilt-telefono");
  const telefono = document.getElementById("telefono");
  if (!escenario || !envoltorio || !telefono) return false;

  const lienzo = document.createElement("canvas");
  lienzo.className = "phone-lienzo";
  lienzo.setAttribute("aria-hidden", "true");
  // Sin GPU (WebGL por software) cada cuadro trabaría la página: ahí se queda el teléfono de CSS.
  const contexto = lienzo.getContext("webgl2", { failIfMajorPerformanceCaveat: true, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!contexto || porSoftware(contexto)) return false;
  // Desde ya: el contexto también se puede perder a media carga, y three.js no lanza ningún error por eso.
  let montado = false;
  let perdidoAlCargar = false;
  lienzo.addEventListener("webglcontextlost", (ev) => {
    ev.preventDefault();
    if (montado) caer();
    else perdidoAlCargar = true;
  });
  lienzo.addEventListener("webglcontextrestored", () => {
    if (montado) mostrar();
  });
  await respirar();

  const renderer = new WebGLRenderer({ canvas: lienzo, context: contexto, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = NeutralToneMapping;

  await respirar();
  const escena = new Scene();
  escena.environment = await cargarReflejos();
  await respirar();
  const { raiz, mat } = construirModelo();
  raiz.matrixAutoUpdate = false;
  escena.add(raiz);
  const sol = new DirectionalLight("#ffffff", 1.1);
  sol.position.set(-0.6, 1, 1.2);
  escena.add(sol);
  const camara = new PerspectiveCamera();

  const brillo = document.createElement("span");
  brillo.className = "phone-brillo";
  telefono.querySelector(".phone-frente")?.append(brillo);

  let ancho = 0;
  let perspectiva = 1600; // la de `.escenario-3d` (en móvil es proporcional al teléfono)
  let W = 0;
  let H = 0;
  let vivo = true;

  function dimensionar() {
    const nuevo = telefono.offsetWidth;
    if (!nuevo) return false;
    ancho = nuevo;
    const dpr = Math.min(window.devicePixelRatio || 1, ancho < 200 ? DPR_MAX_CHICO : DPR_MAX);
    perspectiva = Number.parseFloat(getComputedStyle(escenario).perspective) || 1600;
    W = ancho * MARGEN.x;
    H = ancho * ALTO * MARGEN.y;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    return true;
  }

  function pintarTema() {
    const raizHtml = document.documentElement;
    const oscuro = raizHtml.dataset.theme ? raizHtml.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    const t = oscuro ? TEMAS.oscuro : TEMAS.claro;
    mat.marco.color.set(t.marco);
    mat.antena.color.set(t.marco).multiplyScalar(0.55);
    mat.espalda.color.set(t.espalda);
    mat.modulo.color.set(t.modulo);
    escena.environmentIntensity = t.luz;
  }

  const giro = new Matrix4();
  const paso = new Matrix4();
  function pintar() {
    if (!vivo || !ancho) return;
    const st = telefono.style;
    const se = envoltorio.style;
    const rotY = numero(st, "--rotacion-y", 0);
    const poseX = numero(st, "--pose-x", 0);
    const tx = numero(se, "--tilt-x", 0);
    const ty = numero(se, "--tilt-y", 0);
    const p = numero(se, "--tilt-p", 1e7);
    const dx = numero(se, "--tilt-dx", 0);

    // Mismos giros que phone.css. El eje Y de CSS apunta hacia abajo: rotateX cambia de signo, rotateY no.
    giro.makeRotationX(-tx * RAD);
    giro.multiply(paso.makeRotationY(ty * RAD));
    giro.multiply(paso.makeRotationX(-poseX * RAD));
    giro.multiply(paso.makeRotationY(rotY * RAD));
    raiz.matrix.copy(giro).multiply(paso.makeScale(ancho, ancho, ancho));
    raiz.matrixWorldNeedsUpdate = true;

    // Las dos perspectivas de CSS se suman en 1/d; `--tilt-dx` va entre una y otra.
    const d = 1 / (1 / perspectiva + 1 / p);
    camara.position.set(0, 0, d);
    camara.near = d - ancho * 1.5;
    camara.far = d + ancho * 1.5;
    camara.fov = (2 * Math.atan(H / 2 / d)) / RAD;
    camara.aspect = W / H;
    camara.updateProjectionMatrix();
    const e = camara.projectionMatrix.elements;
    e[8] -= ((2 / W) * dx * d) / p;
    e[12] += (2 / W) * dx * d * (1 - d / p);
    camara.projectionMatrixInverse.copy(camara.projectionMatrix).invert();
    renderer.render(escena, camara);

    // Reflejo sobre el vidrio de la pantalla: se corre con el ángulo total.
    const angulo = (rotY + ty) * RAD;
    escenario.style.setProperty("--sombra-ancho", (0.3 + 0.7 * Math.abs(Math.cos(angulo))).toFixed(3));
    brillo.style.setProperty("--brillo", (Math.sin(angulo) * 100).toFixed(1));
  }

  const caer = () => {
    vivo = false;
    delete telefono.dataset.cuerpo;
    delete escenario.dataset.cuerpo;
    telefono.dispatchEvent(new CustomEvent("yaruki:cuerpo", { detail: { activo: false } }));
  };
  const mostrar = () => {
    vivo = true;
    escenario.dataset.cuerpo = "3d";
    telefono.dataset.cuerpo = "3d";
    dimensionar(); // la perspectiva depende de `data-cuerpo`, y la ventana pudo cambiar mientras no había contexto
    pintarTema(); // el tema pudo cambiar durante la carga (la demo del modo oscuro)
    pintar();
    telefono.dispatchEvent(new CustomEvent("yaruki:cuerpo", { detail: { activo: true } }));
  };

  pintarTema();
  await respirar();
  if (!dimensionar()) return false;
  await respirar();
  // Compila los programas sin trabar la página (KHR_parallel_shader_compile) antes de enseñar nada.
  await renderer.compileAsync(escena, camara);
  // Primer dibujo por partes, aún sin enseñarlo: sube la geometría a la gráfica en tareas cortas.
  const piezas = [...raiz.children];
  for (let i = 0; i < piezas.length; i += 6) {
    await respirar();
    piezas.forEach((o, j) => (o.visible = j >= i && j < i + 6));
    pintar();
  }
  for (const o of piezas) o.visible = true;
  await respirar();
  // Contexto perdido o un programa que esta GPU no pudo enlazar: se queda el teléfono de CSS.
  if (perdidoAlCargar || contexto.isContextLost() || renderer.info.programs.some((p) => p.diagnostics?.runnable === false)) {
    brillo.remove();
    return false;
  }
  escenario.prepend(lienzo);
  montado = true;
  mostrar();

  const ob = new MutationObserver(pintar);
  ob.observe(telefono, { attributes: true, attributeFilter: ["style"] });
  ob.observe(envoltorio, { attributes: true, attributeFilter: ["style"] });
  const alCambiarTema = () => {
    pintarTema();
    pintar();
  };
  new MutationObserver(alCambiarTema).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", alCambiarTema);
  const alCambiarTamano = () => {
    if (dimensionar()) pintar();
  };
  new ResizeObserver(alCambiarTamano).observe(telefono);
  // Otro monitor u otro zoom: cambia la densidad sin que cambie el ancho del teléfono.
  let densidad = window.devicePixelRatio;
  window.addEventListener("resize", () => {
    if (densidad === window.devicePixelRatio) return;
    densidad = window.devicePixelRatio;
    alCambiarTamano();
  });
  return true;
}
