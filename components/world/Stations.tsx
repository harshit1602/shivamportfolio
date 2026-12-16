"use client";

import { Html } from "@react-three/drei";
import { useFrame, type ThreeElements, type ThreeEvent } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { skills } from "@/lib/content";
import { getUI, setUI, useUI } from "@/lib/store";
import { Chain, pinsAlong, type ChainHandle } from "./Chain";
import { engraving, face, LINK, materials } from "./materials";
import { gasCylinder, gear, links, sprocket, sprocketRadius } from "./parts";
import { FINAL, LAST, loopPoint, machine, near, snap, span, station, useStation } from "./stage";

function Station({ i, children }: { i: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (ref.current) ref.current.visible = near(i);
  });
  return <group ref={ref} position={station(i)}>{children}</group>;
}

const Part = (props: ThreeElements["mesh"]) => <mesh castShadow receiveShadow {...props} />;

/* ---------- Home: a chain with one link missing ---------- */

export function HomeStation() {
  const m = materials();
  const S = 1.75;
  const sides = useMemo(() => {
    const make = (dir: 1 | -1) =>
      pinsAlong(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(dir * S * 0.5, 0, 0),
          new THREE.Vector3(dir * 5, 0.7, -0.8),
          new THREE.Vector3(dir * 11, 3.4, -4),
          new THREE.Vector3(dir * 19, 8.5, -11),
          new THREE.Vector3(dir * 32, 18, -26),
        ]),
        22,
        S,
      );
    return [make(-1), make(1)];
  }, []);
  const chains = useRef<(ChainHandle | null)[]>([]);
  useStation(0, ({ time, p }) => {
    chains.current.forEach((c, k) =>
      c?.lay((pin, out) => {
        // The loose ends drift; the anchored ends stay put.
        const slack = Math.max(0, 1 - pin / 12);
        out.copy(sides[k][pin]);
        out.y += Math.sin(time * 0.9 + pin * 0.45 + k * 2) * 0.09 * slack;
        out.x += (k ? 1 : -1) * (0.35 + p * 0.8) * slack;
      }),
    );
  });
  return (
    <Station i={0}>
      {[0, 1].map((k) => (
        // Each side starts with an inner link, the half that needs an outer one to join it
        <group key={k}>
          <InnerFirst refTo={(c) => { chains.current[k] = c; }} scale={S} inner={m.darkSteel} outer={m.steel} />
        </group>
      ))}
    </Station>
  );
}

function InnerFirst({ refTo, scale, outer, inner }: { refTo: (c: ChainHandle | null) => void; scale: number; outer: THREE.Material; inner: THREE.Material }) {
  const base = useRef<ChainHandle>(null);
  useLayoutEffect(() => {
    // Shift by one so index 0 is an unused outer slot and the visible run begins with an inner link.
    refTo({
      lay: (place) =>
        base.current?.lay((pin, out) => {
          if (pin === 0) out.set(0, -500, 0);
          else place(pin - 1, out);
        }),
    });
    return () => refTo(null);
  });
  return <Chain ref={base} count={22} scale={scale} material={outer} inner={inner} skip={0} />;
}

/* ---------- Keka: every link is checked before it ships ---------- */

const LINE = 7;
const LINE_GAP = 3.5;

export function KekaStation() {
  const m = materials();
  const solids = useRef<(THREE.Group | null)[]>([]);
  const sheet = useRef<THREE.MeshBasicMaterial>(null);
  const x = station(2)[0];
  const geo = links();
  const { steel, dark, wire, outerEdges } = useMemo(() => {
    const keep = new THREE.Plane(new THREE.Vector3(1, 0, 0), -x);
    const cut = new THREE.Plane(new THREE.Vector3(-1, 0, 0), x);
    const clip = (base: THREE.Material) => Object.assign(base.clone(), { clippingPlanes: [keep] });
    return {
      steel: clip(m.steel),
      dark: clip(m.darkSteel),
      wire: new THREE.LineBasicMaterial({ color: new THREE.Color(0.1, 0.95, 0.55), clippingPlanes: [cut], toneMapped: false }),
      outerEdges: [new THREE.EdgesGeometry(geo.outer, 14), new THREE.EdgesGeometry(geo.inner, 14)],
    };
  }, [x, geo, m]);
  const glow = useMemo(
    () =>
      engraving(64, 256, (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, "#000");
        g.addColorStop(0.15, "#fff");
        g.addColorStop(0.85, "#fff");
        g.addColorStop(1, "#000");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 256);
      }),
    [],
  );

  useStation(2, ({ time, on }) => {
    const total = LINE * LINE_GAP;
    solids.current.forEach((g, i) => {
      if (!g) return;
      const at = ((i * LINE_GAP + time * 0.95) % total) - total / 2;
      g.position.x = at;
      // Enters and leaves the line quietly, clear of the text
      g.scale.setScalar(1.5 * span(at, -6.6, -5) * (1 - span(at, 5.6, 7.4)) + 0.0001);
      g.rotation.x = time * 0.3 + i;
    });
    if (sheet.current) sheet.current.opacity = (0.2 + Math.sin(time * 9) * 0.015) * on;
  });

  return (
    <Station i={2}>
      {Array.from({ length: LINE }, (_, i) => (
        <group key={i} ref={(g) => { solids.current[i] = g; }} position={[0, 1.9, -2.6]}>
          <mesh geometry={i % 2 ? geo.inner : geo.outer} material={i % 2 ? dark : steel} castShadow receiveShadow />
          <lineSegments geometry={outerEdges[i % 2]} material={wire} />
        </group>
      ))}
      {/* Scanner: a steel frame with a sheet of light across it */}
      {[
        [0, 3.5, -1, 0.5, 0.42, 8.2],
        [0, -3.1, -1, 0.5, 0.42, 8.2],
        [0, 0.2, 3.1, 0.5, 7, 0.42],
        [0, 0.2, -5.1, 0.5, 7, 0.42],
      ].map(([px, py, pz, w, h, d], k) => (
        <group key={k} position={[px, py, pz]}>
          <Part material={m.darkSteel}><boxGeometry args={[w, h, d]} /></Part>
          <mesh position={[0, k === 0 ? -0.22 : k === 1 ? 0.22 : 0, k === 2 ? -0.22 : k === 3 ? 0.22 : 0]}>
            <boxGeometry args={[0.07, k < 2 ? 0.03 : 6.2, k < 2 ? 7.6 : 0.03]} />
            <meshBasicMaterial color={[0.5, 4.2, 2.2]} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.2, -1]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[7.8, 6.2]} />
        <meshBasicMaterial ref={sheet} color="#3dffa6" alphaMap={glow} transparent opacity={0} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* Rail the line runs on */}
      <Part position={[0.6, 0.55, -2.6]} material={m.darkSteel}><boxGeometry args={[12.5, 0.12, 0.9]} /></Part>
      <Part position={[0.6, -2.2, 1]} material={m.darkSteel}><boxGeometry args={[12.5, 0.12, 0.9]} /></Part>
    </Station>
  );
}

/* ---------- HP Gas: a yard of 24, one short ---------- */

const COLS = 6;
const ROWS = 4;
const MISSING = 15;
const slot = (i: number): [number, number] => [((i % COLS) - (COLS - 1) / 2) * 2.15, (Math.floor(i / COLS) - (ROWS - 1) / 2) * 2.15];
const dummy = new THREE.Object3D();

function Drive({ straight, teeth, scale, ...props }: ThreeElements["group"] & { straight: number; teeth: number; scale: number }) {
  const m = materials();
  const wheels = useRef<(THREE.Mesh | null)[]>([]);
  const chain = useRef<ChainHandle>(null);
  const wheel = useMemo(() => sprocket(teeth), [teeth]);
  const count = straight * 2 + teeth;
  const group = useRef<THREE.Group>(null);
  useStation(3, ({ time, p }) => {
    // Lifts away when the camera goes overhead for the count
    if (group.current) group.current.position.y = 4.2 + span(p, 0.35, 0.7) * 22;
    const d = time * 1.5;
    chain.current?.lay((pin, out) => void loopPoint(pin + d, straight, teeth, out));
    wheels.current.forEach((w) => w && (w.rotation.z = Math.PI / 2 - d / sprocketRadius(teeth)));
  });
  return (
    <group ref={group} {...props} scale={scale}>
      <Chain ref={chain} count={count} material={m.steel} inner={m.darkSteel} />
      {[-1, 1].map((s, k) => (
        <group key={s} position-x={(s * straight) / 2}>
          <Part ref={(w) => { wheels.current[k] = w; }} geometry={wheel} material={m.brass} />
          <Part rotation-x={Math.PI / 2} material={m.darkSteel}><cylinderGeometry args={[0.42, 0.42, 1.5, 32]} /></Part>
        </group>
      ))}
    </group>
  );
}

export function HpStation() {
  const m = materials();
  const { painted, brass } = gasCylinder();
  const meshes = useRef<(THREE.InstancedMesh | null)[]>([]);
  const hops = useRef(Array.from({ length: COLS * ROWS }, () => 0));
  const found = useRef(0);
  const floorFade = useMemo(
    () =>
      engraving(256, 256, (ctx) => {
        const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
        g.addColorStop(0, "#fff");
        g.addColorStop(0.55, "#bbb");
        g.addColorStop(1, "#000");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 256);
      }),
    [],
  );
  const outline = useMemo(
    () =>
      engraving(1024, 768, (ctx) => {
        const u = 1024 / 16;
        ctx.translate(512, 384);
        ctx.strokeStyle = ctx.fillStyle = "#ffffff";
        ctx.lineWidth = 0.1 * u;
        ctx.strokeRect(-6.9 * u, -4.75 * u, 13.8 * u, 9.5 * u);
        ctx.lineWidth = 0.035 * u;
        for (let i = 0; i < COLS * ROWS; i++) {
          const [x, z] = slot(i);
          ctx.beginPath();
          ctx.arc(x * u, z * u, 0.9 * u, 0, Math.PI * 2);
          ctx.stroke();
        }
      }),
    [],
  );

  useStation(3, ({ dt, on }) => {
    const solved = getUI().countSolved;
    found.current = solved ? Math.min(1, found.current + (dt || 1) * 0.9) : 0;
    for (let i = 0; i < COLS * ROWS; i++) {
      const [x, z] = slot(i);
      hops.current[i] = Math.max(0, hops.current[i] - dt * 1.9);
      const h = hops.current[i];
      // They land in a wave as the camera arrives
      const landed = snap(on * 2.2 - (i % COLS) * 0.12 - Math.floor(i / COLS) * 0.08);
      let y = (1 - landed) * 11 + Math.sin(h * Math.PI) * 1.5;
      let s = 1.08;
      if (i === MISSING) {
        s = solved ? 1.08 : 0.00001;
        y = (1 - snap(found.current)) * 12;
      }
      dummy.position.set(x, y, z);
      dummy.rotation.y = i * 2.4 + h * Math.PI * 2;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      meshes.current.forEach((mesh) => mesh?.setMatrixAt(i, dummy.matrix));
    }
    meshes.current.forEach((mesh) => {
      if (!mesh) return;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.frustumCulled = false;
    });
  });

  const hop = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.instanceId !== undefined) hops.current[e.instanceId] = 1;
  };

  return (
    <Station i={3}>
      <instancedMesh ref={(x) => { meshes.current[0] = x; }} args={[painted, m.paint, COLS * ROWS]} castShadow receiveShadow onClick={hop} />
      <instancedMesh ref={(x) => { meshes.current[1] = x; }} args={[brass, m.brass, COLS * ROWS]} castShadow />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02} receiveShadow>
        <circleGeometry args={[30, 64]} />
        <meshStandardMaterial color="#14306e" metalness={0} roughness={0.72} alphaMap={floorFade} transparent />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.012}>
        <planeGeometry args={[16, 12]} />
        <meshBasicMaterial map={outline} transparent opacity={0.75} depthWrite={false} />
      </mesh>
      <Drive straight={11} teeth={16} scale={1.1} position={[3.2, 4.2, -8]} />
    </Station>
  );
}

/* ---------- Skills: seven gears, one train ---------- */

const MODULE = 0.3;
// teeth, driven by, at angle (degrees), spokes
const TRAIN: [number, number, number, number][] = [
  [24, -1, 0, 5],
  [14, 0, 35, 4],
  [12, 0, -40, 4],
  [10, 0, 112, 3],
  [18, 0, 205, 5],
  [16, 1, -25, 5],
  [12, 4, 98, 4],
];
const placed = TRAIN.reduce<{ x: number; y: number; r: number; ratio: number; phase: number }[]>((all, [teeth, parent, deg]) => {
  const r = (MODULE * teeth) / 2;
  if (parent < 0) return [...all, { x: 0, y: 0, r, ratio: 1, phase: 0 }];
  const up = all[parent];
  const at = THREE.MathUtils.degToRad(deg);
  const k = TRAIN[parent][0] / teeth;
  // A tooth of the driver must meet a gap of the driven gear at the point where they touch.
  return [...all, {
    x: up.x + Math.cos(at) * (up.r + r), y: up.y + Math.sin(at) * (up.r + r), r,
    ratio: -up.ratio * k,
    phase: at + Math.PI + Math.PI / teeth + k * (at - up.phase),
  }];
}, []);

export function SkillsStation() {
  const m = materials();
  const selected = useUI((s) => s.skill);
  const here = useUI((s) => s.active === 4);
  const gears = useRef<(THREE.Group | null)[]>([]);
  const lift = useRef(TRAIN.map(() => 0));
  const turn = useRef(0);
  const geometry = useMemo(() => TRAIN.map(([teeth, , , spokes]) => gear(teeth, MODULE, 0.85, spokes)), []);
  const base = [m.steel, m.brass, m.darkSteel, m.brass, m.steel, m.darkSteel, m.brass];

  useStation(4, ({ dt, on, p }) => {
    turn.current += dt * 0.28;
    const angle = turn.current + p * 1.6;
    gears.current.forEach((g, i) => {
      if (!g) return;
      const k = snap(on * 2 - i * 0.11);
      lift.current[i] = THREE.MathUtils.damp(lift.current[i], getUI().skill === i ? 1 : 0, 8, dt || 1);
      g.position.z = (1 - k) * (i % 2 ? 16 : -16);
      g.rotation.z = placed[i].phase + angle * placed[i].ratio + (1 - k) * 3;
    });
  });

  return (
    <Station i={4}>
      {TRAIN.map((_, i) => {
        const { x, y, r } = placed[i];
        const hub = Math.max(r * 0.2, 0.28);
        return (
          <group key={i} position={[x, y, 0]}>
            <group ref={(g) => { gears.current[i] = g; }} onClick={(e) => { e.stopPropagation(); setUI({ skill: i }); }}>
              <Part geometry={geometry[i]} material={selected === i ? m.link : base[i]} />
              <Part rotation-x={Math.PI / 2} material={m.darkSteel}><cylinderGeometry args={[hub, hub * 1.1, 1.25, 32]} /></Part>
              <Part rotation-x={Math.PI / 2} position-z={0.66} material={m.brass}><cylinderGeometry args={[hub * 0.5, hub * 0.5, 0.1, 6]} /></Part>
            </group>
            {here && selected === i && (
              <Html position={[0, r * 0.62, 0.9]} center zIndexRange={[5, 0]}><div className="gear-label">{skills[i].name}</div></Html>
            )}
          </group>
        );
      })}
    </Station>
  );
}

/* ---------- Education: still in the fire ---------- */

const SPARKS = 260;

export function EducationStation() {
  const m = materials();
  const light = useRef<THREE.PointLight>(null);
  const coil = useMemo(() => {
    class Helix extends THREE.Curve<THREE.Vector3> {
      constructor() {
        super();
      }
      getPoint(t: number, out = new THREE.Vector3()) {
        const turns = 5;
        const a = t * Math.PI * 2 * turns;
        return out.set((t - 0.5) * 6.4, Math.cos(a) * 1.75, Math.sin(a) * 1.75);
      }
    }
    return new THREE.TubeGeometry(new Helix(), 260, 0.15, 14);
  }, []);
  const { geometry, material } = useMemo(() => {
    const seed = new Float32Array(SPARKS * 4);
    for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
    geometry.setAttribute("seed", new THREE.BufferAttribute(seed, 4));
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      uniforms: { uTime: { value: 0 }, uOn: { value: 0 } },
      vertexShader: `
        attribute vec4 seed; uniform float uTime; uniform float uOn; varying float vLife;
        void main() {
          float life = fract(uTime * (0.22 + seed.x * 0.35) + seed.y);
          vLife = (1.0 - life) * uOn;
          vec3 dir = normalize(vec3(seed.z - 0.35, 0.5 + seed.x * 0.9, seed.w - 0.5));
          vec3 p = vec3(0.9 + seed.w * 0.8 - 0.4, 0.2, 0.0) + dir * life * (3.0 + seed.y * 7.0);
          p.y -= life * life * 5.2;
          p.x += sin(uTime * 2.0 + seed.z * 20.0) * 0.14 * life;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (14.0 + seed.z * 34.0) * (1.0 - life * 0.6) / -mv.z * 2.2;
        }`,
      fragmentShader: `
        varying float vLife;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(mix(vec3(2.0, 0.25, 0.02), vec3(5.0, 2.2, 0.7), vLife) * a, a * vLife);
        }`,
    });
    return { geometry, material };
  }, []);

  useStation(5, ({ time, on }) => {
    material.uniforms.uTime.value = time;
    material.uniforms.uOn.value = on;
    if (light.current) light.current.intensity = (85 + Math.sin(time * 13) * 8 + Math.sin(time * 7.3) * 11) * on;
  });

  return (
    <Station i={5}>
      <Part geometry={coil} material={m.copper} />
      {[-3.2, 3.2].map((x) => (
        <Part key={x} position={[x, -3.2, 0]} material={m.copper}><cylinderGeometry args={[0.15, 0.15, 6.4, 18]} /></Part>
      ))}
      <Part position={[0, -5, 0]}><boxGeometry args={[9, 1, 3.4]} /><meshStandardMaterial color="#2a211d" roughness={0.8} /></Part>
      <points geometry={geometry} material={material} frustumCulled={false} />
      <pointLight ref={light} color="#ff6a22" position={[0.6, -1.35, 0.2]} distance={26} />
    </Station>
  );
}

/* ---------- Achievements: the medal ---------- */

export function AchievementsStation() {
  const m = materials();
  const medal = useRef<THREE.Group>(null);
  const spin = useRef(0);
  const disc = useMemo(
    () =>
      new THREE.LatheGeometry(
        [[0, -0.16], [2.2, -0.16], [2.26, -0.24], [2.55, -0.24], [2.62, -0.17], [2.62, 0.17], [2.55, 0.24], [2.26, 0.24], [2.2, 0.16], [0, 0.16]].map(([x, y]) => new THREE.Vector2(x, y)),
        120,
      ).rotateX(Math.PI / 2),
    [],
  );
  const faceDisc = useMemo(() => {
    const g = new THREE.CircleGeometry(2.2, 96);
    const { position: at, normal } = g.attributes;
    for (let i = 0; i < at.count; i++) {
      const n = new THREE.Vector3(at.getX(i) * 0.14, at.getY(i) * 0.14, 1).normalize();
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    return g;
  }, []);
  const relief = useMemo(
    () =>
      engraving(1024, 1024, (ctx) => {
        ctx.fillStyle = "#7a4a12";
        ctx.fillRect(0, 0, 1024, 1024);
        ctx.filter = "blur(1.5px)";
        ctx.translate(512, 512);
        ctx.fillStyle = ctx.strokeStyle = "#ffdc9a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `750 188px ${face()}`;
        ctx.fillText("WINNER", 0, -20);
        ctx.font = `650 66px ${face()}`;
        ctx.fillText("NATIONAL KHO-KHO", 0, 122);
        ctx.fillText("DAV", 0, -176);
        // Nine players: eight seated in line, facing alternate ways, and one on the move
        for (let i = 0; i < 9; i++) {
          const x = (i - 4) * 62;
          const up = i === 8 ? -22 : 0;
          ctx.beginPath();
          ctx.arc(x, 222 + up, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(x + (i % 2 ? 5 : -5), 258 + up, 17, i === 8 ? 34 : 22, i === 8 ? 0.4 : 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(0, 0, 455, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 90; i++) {
          const a = (i / 90) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 482, Math.sin(a) * 482, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }),
    [],
  );
  const faceMaterial = useMemo(() => {
    const g = m.gold.clone();
    g.color.set("#ffffff");
    g.map = relief;
    g.bumpMap = relief;
    g.bumpScale = 5;
    g.roughness = 0.38;
    return g;
  }, [m, relief]);
  const S = 0.82;
  const sides = useMemo(
    () =>
      [-1, 1].map((dir) =>
        pinsAlong(new THREE.CatmullRomCurve3([new THREE.Vector3(dir * 0.1, 3.75, 0), new THREE.Vector3(dir * 1.7, 5.6, -0.8), new THREE.Vector3(dir * 4.2, 10, -3), new THREE.Vector3(dir * 8, 18, -7)]), 18, S),
      ),
    [],
  );

  useStation(6, ({ time, dt, on, p }) => {
    spin.current = Math.max(0, spin.current - dt * 0.5);
    if (medal.current) {
      medal.current.rotation.y = Math.sin(time * 0.7) * 0.42 + (1 - snap(on * 1.3)) * 7 + spin.current * spin.current * 12 + p * 0.3;
    }
  });

  return (
    <Station i={6}>
      <group ref={medal} onClick={() => (spin.current = 1)}>
        <Part geometry={disc} material={m.gold} />
        {[0, Math.PI].map((ry) => (
          <group key={ry} rotation-y={ry}>
            <mesh position-z={0.165} geometry={faceDisc} material={faceMaterial} receiveShadow />
          </group>
        ))}
        <Part position={[0, 2.78, 0]} material={m.gold}><torusGeometry args={[0.24, 0.075, 16, 40]} /></Part>
      </group>
      {sides.map((pins, k) => (
        <Chain key={k} count={18} scale={S} material={m.gold} inner={m.gold} place={(pin, out) => void out.copy(pins[pin])} />
      ))}
    </Station>
  );
}

/* ---------- Contact: the link goes in and the machine starts ---------- */

export function ContactStation() {
  const m = materials();
  const { straight, teeth, gap, scale } = FINAL;
  const company = useUI((s) => s.company);
  const wheels = useRef<(THREE.Group | null)[]>([]);
  const chain = useRef<ChainHandle>(null);
  const flash = useRef<THREE.PointLight>(null);
  const ring = useRef<THREE.Mesh>(null);
  const fired = useRef(0);
  const wheel = useMemo(() => sprocket(teeth, 0.4), [teeth]);
  const pinion = useMemo(() => gear(14, 0.17, 0.6, 4), []);
  const name = (company ?? "Your team").toUpperCase();
  const plate = useMemo(
    () =>
      engraving(1024, 256, (ctx) => {
        ctx.fillStyle = "#14181b";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        let px = 150;
        do ctx.font = `700 ${px}px ${face()}`;
        while (ctx.measureText(name).width > 940 && (px -= 6) > 20);
        ctx.fillText(name, 512, 134);
      }),
    [name],
  );

  useStation(LAST, ({ dt }) => {
    chain.current?.lay((pin, out) => void loopPoint(pin + machine.run, straight, teeth, out));
    const a = Math.PI / 2 - machine.run / sprocketRadius(teeth);
    wheels.current.forEach((w) => w && (w.rotation.z = a));
    // A ring of light at the moment the link locks
    fired.current = machine.dock === 1 ? Math.min(1, fired.current + dt * 1.1) : 0;
    const f = fired.current;
    if (flash.current) flash.current.intensity = f > 0 && f < 1 ? (1 - f) * 260 : 0;
    if (ring.current) {
      ring.current.visible = f > 0 && f < 1;
      ring.current.scale.setScalar(0.6 + snap(f) * 6);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - f) * 0.9;
    }
  });

  const R = sprocketRadius(teeth);
  return (
    <Station i={LAST}>
      <group scale={scale}>
        <Chain ref={chain} count={straight * 2 + teeth} skip={gap} material={m.steel} inner={m.darkSteel} />
        {[-1, 1].map((s, k) => (
          <group key={s} position-x={(s * straight) / 2}>
            <group ref={(w) => { wheels.current[k] = w; }}>
              <Part geometry={wheel} material={k ? m.brass : m.steel} />
              <Part geometry={pinion} position-z={-0.9} material={m.brass} />
              {Array.from({ length: 6 }, (_, b) => {
                const at = (b / 6) * Math.PI * 2 + Math.PI / 6;
                return (
                  <Part key={b} position={[Math.cos(at) * R * 0.32, Math.sin(at) * R * 0.32, 0.26]} rotation-x={Math.PI / 2} material={m.darkSteel}>
                    <cylinderGeometry args={[0.13, 0.13, 0.14, 6]} />
                  </Part>
                );
              })}
            </group>
            <Part rotation-x={Math.PI / 2} material={m.darkSteel}><cylinderGeometry args={[0.36, 0.36, 2.6, 36]} /></Part>
          </group>
        ))}
        {/* The machine's name plate */}
        <Part position={[0, 0, -0.1]} material={m.steel}><boxGeometry args={[6.7, 1.7, 0.22]} /></Part>
        <mesh position={[0, 0, 0.03]}><planeGeometry args={[6, 1.5]} /><meshBasicMaterial map={plate} transparent /></mesh>
        {[[-3.1, 0.6], [3.1, 0.6], [-3.1, -0.6], [3.1, -0.6]].map(([x, y]) => (
          <Part key={`${x}${y}`} position={[x, y, 0.03]} rotation-x={Math.PI / 2} material={m.brass}><cylinderGeometry args={[0.08, 0.08, 0.06, 6]} /></Part>
        ))}
        <mesh ref={ring} position={[0.5, R, 0.7]} visible={false}>
          <ringGeometry args={[0.94, 1, 64]} />
          <meshBasicMaterial color={LINK} transparent depthWrite={false} />
        </mesh>
        <pointLight ref={flash} color="#ff8a5a" position={[0.5, R + 0.6, 2]} intensity={0} distance={22} />
      </group>
    </Station>
  );
}
