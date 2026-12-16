"use client";

import { AdaptiveDpr, Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { zones } from "@/lib/content";
import { journey } from "@/lib/store";
import { Chain, pinsAlong } from "./Chain";
import { HeroLink } from "./HeroLink";
import { InterestsStation } from "./InterestsStation";
import { materials } from "./materials";
import { LAST, progress, span, station, STATIONS } from "./stage";
import { AchievementsStation, ContactStation, EducationStation, HomeStation, HpStation, KekaStation, SkillsStation } from "./Stations";

const FOV = 30;

/**
 * Two camera set-ups per stop; scrolling moves from the first to the second.
 * x/y/z: what it looks at. d: distance. az/el: direction in degrees.
 * sx/sy: where that point sits on a wide screen, as a share away from the centre.
 * need: width that has to fit on a phone.
 */
type Shot = { x: number; y: number; z: number; d: number; az: number; el: number; sx: number; sy: number; need: number };
const shot = (x: number, y: number, z: number, d: number, az: number, el: number, sx: number, sy: number, need: number): Shot => ({ x, y, z, d, az, el, sx, sy, need });
const SHOTS: [Shot, Shot][] = [
  [shot(0, 0, 0, 14, -14, 5, 0.14, -0.17, 6), shot(0, 0, 0, 9.5, 20, -4, 0.2, -0.06, 5)],
  [shot(0, 0, 0, 12, -12, 10, 0.22, 0, 7), shot(0, 0, 0, 20.5, 56, 12, 0.25, 0, 9.5)],
  [shot(0.6, 0.1, -0.5, 20, 30, 10, 0.24, 0, 11), shot(0.6, 0.1, -0.5, 18, -26, 7, 0.23, 0, 10)],
  [shot(0.8, 2.2, -1, 30, -28, 13, 0.23, 0.02, 16), shot(0, 0, 0.4, 30, -5, 60, 0.21, 0, 16)],
  [shot(1, 0.3, 0, 44, -30, 6, 0.222, 0, 20), shot(1, 0.3, 0, 42, 14, 3, 0.222, 0, 20)],
  [shot(0, -0.3, 0, 15, -38, 14, 0.21, 0, 8), shot(0, -0.1, 0, 14, 26, 5, 0.21, 0, 8)],
  [shot(0, 1.5, 0, 20, -14, 3, 0.22, 0, 7), shot(0, 0.9, 0, 17, 10, 0, 0.22, 0, 6.5)],
  [shot(0, 0.5, 0, 18.5, 30, 9, 0.215, 0, 6.6), shot(0, 0.5, 0, 18, 12, 1, 0.215, 0, 6.6)],
  [shot(0.2, 0.9, 0, 32, 46, 9, 0.215, 0, 13), shot(0, 0, 0, 36, -12, 8, 0.215, 0, 17.5)],
];

/** Tint of the rim light at each stop. */
const RIMS = ["#ff8a5c", "#ffffff", "#2dffa0", "#5b8dff", "#ffffff", "#ff5a1f", "#ff9ac0", "#ffffff", "#ffffff"].map((c) => new THREE.Color(c));

function Director({ hero }: { hero: THREE.Vector3 }) {
  const { camera, size, scene } = useThree();
  const key = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.DirectionalLight>(null);
  const look = useRef({ x: 0, y: 0 });
  const pointer = useRef({ x: 0, y: 0 });
  const target = useMemo(() => new THREE.Vector3(), []);
  const aim = useMemo(() => new THREE.Object3D(), []);
  const colors = useMemo(() => zones.map((z) => [new THREE.Color(z.glow), new THREE.Color(z.floor)] as const), []);
  const backdrop = useMemo(
    () =>
      new THREE.ShaderMaterial({
        depthTest: false, depthWrite: false, toneMapped: false,
        uniforms: { uGlow: { value: new THREE.Color() }, uEdge: { value: new THREE.Color() }, uAt: { value: new THREE.Vector2() }, uAspect: { value: 1 } },
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }",
        fragmentShader: `
          varying vec2 vUv; uniform vec3 uGlow; uniform vec3 uEdge; uniform vec2 uAt; uniform float uAspect;
          void main() {
            vec2 d = (vUv - uAt) * vec2(min(uAspect, 1.5), 1.0);
            float g = exp(-dot(d, d) * 5.2);
            // A touch of grain keeps the gradient from banding
            float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
            gl_FragColor = vec4(mix(uEdge, uGlow, g) + grain * 0.006, 1.0);
          }`,
      }),
    [],
  );

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / innerHeight) * 2 - 1;
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);

  // Runs before everything that reads the journey this frame
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (journey.reduced) {
      journey.smooth = journey.t;
      journey.local = journey.localTarget;
      return;
    }
    const crossed = Math.round(journey.smooth);
    journey.smooth = THREE.MathUtils.damp(journey.smooth, journey.t, 4, dt);
    if (Math.abs(journey.smooth - journey.t) < 0.0004) journey.smooth = journey.t;
    // A new section starts from its own beginning, not from where the last one ended
    if (Math.round(journey.smooth) !== crossed) journey.local = journey.localTarget;
    journey.local = THREE.MathUtils.damp(journey.local, journey.localTarget, 5, dt);
  }, -2);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = THREE.MathUtils.clamp(journey.smooth, 0, STATIONS - 1);
    const i = Math.min(STATIONS - 2, Math.floor(t));
    const u = t - i;
    const e = span(u, 0, 1);
    const pa = span(progress(i), 0, 1);
    const pb = span(progress(i + 1), 0, 1);
    const mix = (k: keyof Shot) =>
      THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(SHOTS[i][0][k], SHOTS[i][1][k], pa),
        THREE.MathUtils.lerp(SHOTS[i + 1][0][k], SHOTS[i + 1][1][k], pb),
        e,
      );

    const wide = size.width >= 1024;
    const aspect = size.width / size.height;
    const view = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const fit = mix("need") / (view * aspect * (wide ? 0.56 : 0.9));
    const arc = Math.sin(Math.PI * e);
    // Dives in close to the link between stops
    const d = THREE.MathUtils.lerp(Math.max(mix("d"), fit), 10, arc * 0.6);

    look.current.x = THREE.MathUtils.damp(look.current.x, journey.reduced ? 0 : pointer.current.x, 2.5, dt);
    look.current.y = THREE.MathUtils.damp(look.current.y, journey.reduced ? 0 : pointer.current.y, 2.5, dt);
    const az = THREE.MathUtils.degToRad(mix("az") + look.current.x * 7 + arc * 34);
    const el = THREE.MathUtils.degToRad(mix("el") + look.current.y * 4 + arc * 8);

    const a = station(i);
    const b = station(i + 1);
    target.set(
      THREE.MathUtils.lerp(a[0], b[0], e) + mix("x"),
      THREE.MathUtils.lerp(a[1], b[1], e) + mix("y"),
      mix("z"),
    );
    target.lerp(hero, arc * 0.85);
    camera.position.set(
      target.x + d * Math.sin(az) * Math.cos(el),
      target.y + d * Math.sin(el),
      target.z + d * Math.cos(az) * Math.cos(el),
    );
    camera.up.set(Math.sin(arc * 0.12), Math.cos(arc * 0.12), 0);
    camera.lookAt(target);

    // On phones the photos have the screen to themselves, so they sit nearer the middle
    const photos = span(1 - Math.abs(journey.smooth - 7), 0.5, 1);
    const sx = (wide ? mix("sx") : 0) * (1 - arc);
    const sy = wide ? mix("sy") * (1 - arc) : (-0.19 + 0.1 * photos) * (1 - arc * 0.7);
    (camera as THREE.PerspectiveCamera).setViewOffset(size.width, size.height, -sx * size.width, -sy * size.height, size.width, size.height);

    const un = backdrop.uniforms;
    un.uGlow.value.lerpColors(colors[i][0], colors[i + 1][0], e);
    un.uEdge.value.lerpColors(colors[i][1], colors[i + 1][1], e);
    un.uAt.value.set(0.5 + sx, 0.5 - sy);
    un.uAspect.value = aspect;
    const fog = scene.fog as THREE.Fog;
    fog.color.copy(un.uEdge.value).lerp(un.uGlow.value, 0.35);
    fog.near = d + 9;
    fog.far = d + 58;

    if (key.current && rim.current) {
      key.current.position.set(target.x - 7, target.y + 16, target.z + 12);
      rim.current.position.set(target.x + 12, target.y + 5, target.z - 12);
      rim.current.color.lerpColors(RIMS[i], RIMS[i + 1], e);
      aim.position.copy(target);
      aim.updateMatrixWorld();
    }
  }, 0);

  return (
    <>
      <mesh material={backdrop} renderOrder={-10} frustumCulled={false}><planeGeometry args={[2, 2]} /></mesh>
      <directionalLight ref={key} target={aim} intensity={1.9} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-14, 14, 14, -14, 1, 50]} />
      </directionalLight>
      <directionalLight ref={rim} target={aim} intensity={1.7} />
    </>
  );
}

/** The chain that links one stop to the next. The camera rides beside it. */
function RunningChain() {
  const m = materials();
  const ref = useRef<THREE.Group>(null);
  const { pins, count } = useMemo(() => {
    const points: THREE.Vector3[] = [];
    for (let i = 0; i < STATIONS; i++) {
      const [x, y] = station(i);
      if (i > 0) points.push(new THREE.Vector3(x - 16, y - 5, -10));
      points.push(new THREE.Vector3(x, y + (i === 3 ? 13 : i % 2 ? 10 : -9), -22));
      if (i < STATIONS - 1) {
        const n = station(i + 1);
        points.push(new THREE.Vector3(x + 16, y + 4, -10), new THREE.Vector3(x + 30, (y + n[1]) / 2 - 2.2, -1.5));
      }
    }
    const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
    const pitch = 1.5;
    const count = Math.floor(curve.getLength() / pitch) - 4;
    return { pins: pinsAlong(curve, count, pitch), count };
  }, []);
  useFrame(() => {
    if (!ref.current) return;
    const off = Math.min(1, 2 * Math.abs(journey.smooth - Math.round(journey.smooth)));
    ref.current.visible = off > 0.08 && journey.smooth < LAST;
    // Sinks into the haze at each stop so it never sits behind the text
    ref.current.position.z = -70 * (1 - span(off, 0.05, 0.75));
  });
  return (
    <group ref={ref}>
      <Chain light shadow={false} count={count} scale={1.5} material={m.steel} inner={m.darkSteel} place={(pin, out) => void out.copy(pins[pin])} />
    </group>
  );
}

/** Photographic studio: large soft boxes that give metal something to reflect. */
function Studio() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={["#2b3238"]} />
      <Lightformer form="rect" intensity={2.7} position={[0, 8, 2]} rotation-x={Math.PI / 2} scale={[14, 5, 1]} />
      <Lightformer form="rect" intensity={2.2} position={[-9, 2, 3]} rotation-y={Math.PI / 2.4} scale={[2.2, 12, 1]} />
      <Lightformer form="rect" intensity={2} position={[9, 1, 4]} rotation-y={-Math.PI / 2.6} scale={[1.2, 12, 1]} />
      <Lightformer form="rect" intensity={1.2} position={[2, 1, 10]} rotation-y={Math.PI} scale={[11, 4, 1]} />
      <Lightformer form="rect" intensity={1.1} color="#9fc3ff" position={[0, 3, -10]} scale={[16, 3, 1]} />
      <Lightformer form="rect" intensity={0.5} color="#ffb48a" position={[0, -8, 0]} rotation-x={-Math.PI / 2} scale={[12, 8, 1]} />
    </Environment>
  );
}

const SETS = [HomeStation, KekaStation, HpStation, SkillsStation, EducationStation, AchievementsStation, InterestsStation, ContactStation];

/** Builds the opening first and the rest one by one, so the first view is quick. */
function Sets() {
  const [count, setCount] = useState(1);
  useEffect(() => {
    if (count > SETS.length) return;
    const id = setTimeout(() => setCount(count + 1), count === 1 ? 700 : 120);
    return () => clearTimeout(id);
  }, [count]);
  return (
    <>
      {SETS.slice(0, count).map((Set, i) => <Set key={i} />)}
      {count > SETS.length && <RunningChain />}
    </>
  );
}

function Ready() {
  const frames = useRef(0);
  useFrame(() => {
    if (++frames.current === 3) document.documentElement.dataset.webgl = "on";
  });
  return null;
}

export default function World() {
  const hero = useMemo(() => new THREE.Vector3(), []);
  const [fine, setFine] = useState(true);
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.6]}
      camera={{ fov: FOV, near: 0.5, far: 160, position: [0, 0, 16] }}
      gl={{ antialias: false, powerPreference: "high-performance", localClippingEnabled: true } as never}
      onCreated={({ gl }) => void (gl.localClippingEnabled = true)}
      style={{ touchAction: "pan-y" }}
    >
      <fog attach="fog" args={["#0d151a", 24, 74]} />
      <PerformanceMonitor onDecline={() => setFine(false)} />
      <AdaptiveDpr />
      <Studio />
      <Director hero={hero} />
      <HeroLink position={hero} />
      <Sets />
      <EffectComposer multisampling={fine ? 4 : 2}>
        <Bloom mipmapBlur intensity={0.55} luminanceThreshold={1.5} luminanceSmoothing={0.25} />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        <Vignette offset={0.3} darkness={0.42} />
      </EffectComposer>
      <Ready />
    </Canvas>
  );
}
