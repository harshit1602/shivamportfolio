import * as THREE from "three";

export const LINK = "#ff4316";

/** Fine machining streaks, so highlights break up the way they do on real metal. */
function streaks(vertical = false) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "rgb(150,150,150)";
  ctx.fillRect(0, 0, size, size);
  // Fixed seed: the same surface on every visit
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 2600; i++) {
    const v = Math.floor(90 + rand() * 140);
    ctx.fillStyle = `rgba(${v},${v},${v},${0.08 + rand() * 0.2})`;
    const len = 40 + rand() * 260;
    if (vertical) ctx.fillRect(rand() * size, rand() * size - len / 2, 1, len);
    else ctx.fillRect(rand() * size - len / 2, rand() * size, len, 1);
  }
  for (let i = 0; i < 40; i++) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 60);
    const v = rand() > 0.5 ? 255 : 60;
    g.addColorStop(0, `rgba(${v},${v},${v},.1)`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    ctx.save();
    ctx.translate(rand() * size, rand() * size);
    ctx.fillStyle = g;
    ctx.fillRect(-60, -60, 120, 120);
    ctx.restore();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function make() {
  const brushed = streaks();
  const metal = (color: string, roughness: number, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, roughnessMap: brushed, ...extra });
  return {
    brushed,
    steel: metal("#d5d9dd", 0.4),
    darkSteel: metal("#59616a", 0.5),
    brass: metal("#e0a13c", 0.36),
    gold: metal("#ffc766", 0.3, { envMapIntensity: 1.9 }),
    copper: metal("#e08a5a", 0.34),
    /** The missing link: anodised, so it is the one coloured part in a steel machine */
    link: new THREE.MeshPhysicalMaterial({ color: "#ff4a14", metalness: 0.55, roughness: 0.44, roughnessMap: brushed, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 1.5 }),
    paint: new THREE.MeshPhysicalMaterial({ color: "#b80f0c", metalness: 0.25, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.16 }),
  };
}

let cache: ReturnType<typeof make> | null = null;
export const materials = () => (cache ??= make());

/** Lettering for engraved faces. Returned as a texture on a clear background. */
export function engraving(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export const face = () => getComputedStyle(document.documentElement).getPropertyValue("--font-archivo") || "sans-serif";
