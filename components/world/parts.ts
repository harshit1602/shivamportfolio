import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Machine parts, modelled in code. The pitch of the chain (pin to pin) is 1 unit
 * and everything else is sized from it, so links, sprockets and gears really fit.
 */

const join = (parts: THREE.BufferGeometry[]) => {
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
  parts.forEach((p) => p.dispose());
  return g;
};

const once = <T,>(make: () => T) => {
  let value: T | undefined;
  return () => (value ??= make());
};

/** Tilts the normals of flat faces as if very slightly dished, so studio light rolls across them. */
function dish(g: THREE.BufferGeometry, kx: number, ky = kx) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const nz = n.getZ(i);
    if (Math.abs(nz) < 0.95) continue;
    v.set(p.getX(i) * kx, p.getY(i) * ky, Math.sign(nz)).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/* ---------- Chain ---------- */

function plate(detail: number) {
  const r = 0.46;
  const s = new THREE.Shape();
  const a = (Math.PI * 2) / 3;
  s.absarc(0.5, 0, r, -a, a, false);
  s.quadraticCurveTo(0, 0.25, -0.5 - r * Math.cos(a), r * Math.sin(a));
  s.absarc(-0.5, 0, r, Math.PI - a, Math.PI + a, false);
  s.quadraticCurveTo(0, -0.25, 0.5 + r * Math.cos(a), -r * Math.sin(a));
  for (const x of [-0.5, 0.5]) {
    const hole = new THREE.Path();
    hole.absarc(x, 0, 0.16, 0, Math.PI * 2, true);
    s.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.07, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelOffset: -0.025,
    bevelSegments: detail > 8 ? 3 : 1, curveSegments: detail,
  });
  g.translate(0, 0, -0.035);
  return dish(g, 0.16, 0.5);
}

/** Solid of revolution lying along z, with softened edges. */
function turned(radius: number, length: number, chamfer: number, seg: number) {
  const h = length / 2;
  const g = new THREE.LatheGeometry(
    [[0, -h], [radius - chamfer, -h], [radius, -h + chamfer], [radius, h - chamfer], [radius - chamfer, h], [0, h]].map(
      ([x, y]) => new THREE.Vector2(x, y),
    ),
    seg,
  );
  g.rotateX(Math.PI / 2);
  // Flat faces and crisp chamfers instead of smeared lathe normals
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  g.dispose();
  return smoothAround(flat);
}

/** Smooth round the axis, keep the profile edges hard. */
function smoothAround(g: THREE.BufferGeometry) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const nz = n.getZ(i);
    const radial = Math.sqrt(Math.max(0, 1 - nz * nz));
    const len = Math.hypot(p.getX(i), p.getY(i));
    if (len > 1e-4 && radial > 0.01) n.setXYZ(i, (p.getX(i) / len) * radial, (p.getY(i) / len) * radial, nz);
  }
  return g;
}

export const OUTER_Z = 0.46;
export const INNER_Z = 0.31;

export const heroParts = once(() => ({
  plate: plate(28),
  pin: turned(0.165, 1.16, 0.035, 40),
  roller: turned(0.28, 0.48, 0.03, 48),
}));

const innerLink = (detail: number, seg: number) =>
  join([
    plate(detail).translate(0, 0, INNER_Z),
    plate(detail).translate(0, 0, -INNER_Z),
    turned(0.28, 0.48, 0.03, seg).translate(0.5, 0, 0),
    turned(0.28, 0.48, 0.03, seg).translate(-0.5, 0, 0),
  ]);
const outerLink = (detail: number, seg: number) =>
  join([
    plate(detail).translate(0, 0, OUTER_Z),
    plate(detail).translate(0, 0, -OUTER_Z),
    turned(0.165, 1.16, 0.035, seg).translate(0.5, 0, 0),
    turned(0.165, 1.16, 0.035, seg).translate(-0.5, 0, 0),
  ]);

export const links = once(() => ({ inner: innerLink(14, 28), outer: outerLink(14, 24) }));
/** For the long run of chain between scenes, which is always seen in motion. */
export const linksLight = once(() => ({ inner: innerLink(6, 12), outer: outerLink(6, 10) }));

/* ---------- Sprocket: a wheel whose teeth seat the chain's rollers ---------- */

export const sprocketRadius = (teeth: number) => teeth / (Math.PI * 2);

function roundHoles(shape: THREE.Shape, count: number, at: number, radius: number, offset = 0) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + offset;
    const h = new THREE.Path();
    h.absarc(Math.cos(a) * at, Math.sin(a) * at, radius, 0, Math.PI * 2, true);
    shape.holes.push(h);
  }
}

export function sprocket(teeth: number, depth = 0.34) {
  const R = sprocketRadius(teeth);
  const seat = 0.3;
  const pts: THREE.Vector2[] = [];
  for (let k = 0; k < teeth; k++) {
    const a = (k / teeth) * Math.PI * 2;
    const cx = Math.cos(a) * R;
    const cy = Math.sin(a) * R;
    for (let j = 0; j <= 8; j++) {
      const b = a + Math.PI - THREE.MathUtils.degToRad(82 - (j / 8) * 164) * -1;
      pts.push(new THREE.Vector2(cx + Math.cos(b) * seat, cy + Math.sin(b) * seat));
    }
    // Seats are walked clockwise, so reverse each to keep the outline in order
    const seatPts = pts.splice(pts.length - 9, 9).sort((p, q) => {
      const rel = (v: THREE.Vector2) => Math.atan2(Math.sin(v.angle() - a), Math.cos(v.angle() - a));
      return rel(p) - rel(q);
    });
    pts.push(...seatPts);
    const tip = R + 0.31;
    const mid = a + Math.PI / teeth;
    const w = 0.13 / tip;
    pts.push(new THREE.Vector2(Math.cos(mid - w) * tip, Math.sin(mid - w) * tip));
    pts.push(new THREE.Vector2(Math.cos(mid + w) * tip, Math.sin(mid + w) * tip));
  }
  const s = new THREE.Shape(pts);
  roundHoles(s, 6, R * 0.58, R * 0.17);
  roundHoles(s, 1, 0, R * 0.12);
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 2, curveSegments: 20 });
  g.translate(0, 0, -(depth - 0.08) / 2);
  return dish(g, 0.55 / R);
}

/* ---------- Gear ---------- */

export function gear(teeth: number, module: number, depth: number, spokes: number) {
  const r = (module * teeth) / 2;
  const tip = r + module * 0.92;
  const root = r - module * 1.1;
  const step = (Math.PI * 2) / teeth;
  const pts: THREE.Vector2[] = [];
  const at = (radius: number, angle: number) => pts.push(new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius));
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    at(root, a - step * 0.36);
    at(r - module * 0.35, a - step * 0.285);
    at(r + module * 0.35, a - step * 0.195);
    at(tip, a - step * 0.12);
    at(tip, a + step * 0.12);
    at(r + module * 0.35, a + step * 0.195);
    at(r - module * 0.35, a + step * 0.285);
    at(root, a + step * 0.36);
  }
  const s = new THREE.Shape(pts);
  const rim = root - module * 1.1;
  const hub = Math.max(r * 0.36, module * 1.8);
  if (rim - hub > module * 1.4) {
    // Sector windows between the spokes
    const width = (Math.PI * 2) / spokes;
    const pad = 0.2;
    for (let i = 0; i < spokes; i++) {
      const a = i * width;
      const h = new THREE.Path();
      h.absarc(0, 0, rim, a + pad * 0.7, a + width - pad * 0.7, false);
      h.absarc(0, 0, hub, a + width - pad * 1.5, a + pad * 1.5, true);
      h.closePath();
      s.holes.push(h);
    }
  }
  const b = Math.min(0.05, module * 0.16);
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 24 });
  g.translate(0, 0, -(depth - b * 2) / 2);
  return dish(g, 0.5 / r);
}

/* ---------- LPG cylinder, the familiar 14.2 kg shape ---------- */

const lathe = (profile: [number, number][], seg: number) => {
  const curve = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.LatheGeometry(curve.getPoints(44), seg);
};

export const gasCylinder = once(() => {
  const body = lathe(
    [[0.001, 0.12], [0.4, 0.14], [0.66, 0.26], [0.76, 0.5], [0.775, 0.78], [0.775, 1.1], [0.77, 1.35], [0.69, 1.62], [0.46, 1.8], [0.2, 1.87], [0.001, 1.89]],
    40,
  );
  const seam = new THREE.TorusGeometry(0.778, 0.016, 8, 48).rotateX(Math.PI / 2).translate(0, 0.93, 0);
  const foot = new THREE.LatheGeometry([[0.6, 0], [0.63, 0], [0.63, 0.26], [0.6, 0.26], [0.6, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
  // Guard ring on three stays
  const collar = new THREE.TorusGeometry(0.47, 0.045, 10, 40).rotateX(Math.PI / 2).translate(0, 2.2, 0);
  const stays = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    return new THREE.BoxGeometry(0.2, 0.52, 0.045).translate(0, 1.97, 0.47).rotateY(a);
  });
  const neck = new THREE.CylinderGeometry(0.11, 0.15, 0.16, 20).translate(0, 1.95, 0);
  const valve = new THREE.CylinderGeometry(0.085, 0.085, 0.2, 18).translate(0, 2.1, 0);
  const knob = new THREE.CylinderGeometry(0.12, 0.12, 0.06, 8).translate(0, 2.2, 0);
  return { painted: join([body, seam, foot, collar, ...stays]), brass: join([neck, valve, knob]) };
});
