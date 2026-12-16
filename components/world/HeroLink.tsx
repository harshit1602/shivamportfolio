"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { anatomy } from "@/lib/content";
import { photoAt } from "@/lib/interests";
import { journey, useUI } from "@/lib/store";
import { linkMatrix } from "./Chain";
import { materials } from "./materials";
import { heroParts, OUTER_Z } from "./parts";
import { FINAL, LAST, loopPoint, machine, near, progress, snap, span, station, STATIONS } from "./stage";

type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number };
const pose = (x: number, y: number, z: number, rx: number, ry: number, rz: number, s: number): Pose => ({ x, y, z, rx, ry, rz, s });

/** Where the link is and how it sits at each stop, relative to that stop. */
const POSES: ((p: number, t: number) => Pose)[] = [
  (p, t) => pose(0, -0.15 + Math.sin(t * 0.9) * 0.12, 1.9 + p * 1.2, 0.5 + Math.sin(t * 0.5) * 0.16, -0.55 + Math.sin(t * 0.37) * 0.3, 0.16, 1.75),
  (p, t) => pose(0, Math.sin(t * 0.8) * 0.08, 0, 0.1, 0, 0.08, 1.75),
  (p, t) => pose(THREE.MathUtils.lerp(-4.6, 4.2, span(p, 0.05, 0.95)), -0.75, 1, 0.35 + t * 0.25, 0.25, 0, 1.9),
  (p, t) => {
    // Turns inside the drive, then comes down beside the yard for the count
    const k = span(p, 0.3, 0.7);
    return pose(3.2 - k * 0.2, 4.2 - k * 3.3, -7.6 + k * 14.6, 0.3, t * 0.6, 0.2, 2 - k * 0.6);
  },
  (_, t) => pose(6.9, -5.3, 1.6, 0.5, 0.3 + Math.sin(t * 0.6) * 0.4, 0.5, 1.5),
  (_, t) => pose(0, 0, 0, t * 0.35, 0, 0, 1.6),
  () => pose(0, 3.25, 0, 0, 0, Math.PI / 2, 0.82),
  (p) => {
    // Holds the front photo; lifts off while the wheel brings the next one round
    const turn = photoAt(p);
    const hop = Math.sin(Math.PI * (turn - Math.floor(turn)));
    return pose(0, 2.55 + hop * 0.9, 0.1 + hop * 1.5, hop * 0.9, 0, Math.PI / 2, 0.85);
  },
  (_, t) => pose(0.5, 5.6 + Math.sin(t) * 0.12, 3, 0.7, -0.5, 0.2, 1.7),
];

const mixPose = (a: Pose, b: Pose, u: number): Pose => {
  const l = (k: keyof Pose) => THREE.MathUtils.lerp(a[k], b[k], u);
  return pose(l("x"), l("y"), l("z"), l("rx"), l("ry"), l("rz"), l("s"));
};

const from = new THREE.Vector3();
const to = new THREE.Vector3();
const FRONT = new THREE.Vector3(0, 0, 1);
const docked = new THREE.Matrix4();
const dockPos = new THREE.Vector3();
const dockRot = new THREE.Quaternion();
const dockScale = new THREE.Vector3();

export function HeroLink({ position }: { position: THREE.Vector3 }) {
  const { plate, pin, roller } = heroParts();
  const group = useRef<THREE.Group>(null);
  const parts = useRef<(THREE.Object3D | null)[]>([]);
  const wires = useRef<THREE.Group>(null);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const clock = useRef(0);
  const showLabels = useUI((s) => s.active === 1);

  const edges = useMemo(() => ({ plate: new THREE.EdgesGeometry(plate, 30), roller: new THREE.EdgesGeometry(roller, 30) }), [plate, roller]);

  const { solid, wire, uniforms, solidPlane, wirePlane } = useMemo(() => {
    const solidPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 1e6);
    const wirePlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
    const uniforms = { uHeat: { value: 0 }, uCentre: { value: new THREE.Vector3() }, uTime: { value: 0 } };
    const solid = materials().link.clone();
    solid.clippingPlanes = [solidPlane];
    solid.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vAt;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vAt;\nuniform float uHeat;\nuniform float uTime;\nuniform vec3 uCentre;")
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          vec3 d = vAt - uCentre;
          float glow = smoothstep(-1.5, 1.3, d.x + sin(d.y * 5.0 + uTime * 1.7) * 0.12 + sin(d.z * 7.0 - uTime) * 0.08) * uHeat;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.015), uHeat * 0.93);
          totalEmissiveRadiance += mix(vec3(0.6, 0.02, 0.0), vec3(1.55, 0.5, 0.03), glow * glow) * glow;`,
        );
    };
    const wire = new THREE.LineBasicMaterial({ color: new THREE.Color(0.35, 2.4, 1.25), clippingPlanes: [wirePlane], toneMapped: false });
    return { solid, wire, uniforms, solidPlane, wirePlane };
  }, []);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    if (!journey.reduced) clock.current += dt;
    const time = clock.current;

    const t = THREE.MathUtils.clamp(journey.smooth, 0, STATIONS - 1);
    const i = Math.min(STATIONS - 2, Math.floor(t));
    const u = t - i;
    const e = span(u, 0, 1);
    const A = POSES[i](progress(i), time);
    const B = POSES[i + 1](progress(i + 1), time);
    const P = mixPose(A, B, e);
    const sa = station(i);
    const sb = station(i + 1);
    const arc = Math.sin(Math.PI * e);
    g.position.set(
      THREE.MathUtils.lerp(sa[0], sb[0], e) + P.x,
      THREE.MathUtils.lerp(sa[1], sb[1], e) + P.y,
      P.z + arc * 2.5,
    );
    // Tumbles once on the way between stops
    g.rotation.set(P.rx + e * Math.PI * 2, P.ry + e * Math.PI * 2, P.rz);
    g.scale.setScalar(P.s);

    // Explodes into its parts in About
    const open = near(1) ? span(progress(1), 0.04, 0.5) * span(1 - Math.abs(journey.smooth - 1), 0.6, 1) : 0;
    const z = [OUTER_Z + open * 2.3, -OUTER_Z - open * 2.3, open * -0.95, open * 0.95];
    const [front, back, pins, rollers] = parts.current;
    if (front && back && pins && rollers) {
      front.position.z = z[0];
      back.position.z = z[1];
      pins.position.z = z[2];
      rollers.position.z = z[3];
      rollers.visible = open > 0.01;
    }
    labels.current.forEach((l, k) => {
      if (l) l.style.opacity = String(span(open, 0.55 + k * 0.08, 0.75 + k * 0.08));
    });

    // Red hot in Education
    uniforms.uHeat.value = span(1 - Math.abs(journey.smooth - 5), 0.6, 1) * (1 - progress(5) * 0.25);
    uniforms.uCentre.value.copy(g.position);
    uniforms.uTime.value = time;

    // Half drawing, half metal while it passes the scanner in Keka
    const scanning = Math.abs(journey.smooth - 2) < 0.35;
    const scan = station(2)[0];
    solidPlane.constant = scanning ? -scan : 1e6;
    wirePlane.constant = scan;
    if (wires.current) wires.current.visible = scanning;

    // Locks into the last machine and runs with it
    if (near(LAST)) {
      const want = journey.smooth > LAST - 0.03 && (progress(LAST) > 0.16 || journey.reduced) ? 1 : 0;
      machine.dock = journey.reduced ? want : THREE.MathUtils.clamp(machine.dock + (want ? dt * 0.85 : -dt * 1.6), 0, 1);
      machine.speed = THREE.MathUtils.damp(machine.speed, machine.dock === 1 && !journey.reduced ? 2.1 : 0, 0.9, dt);
      machine.run += machine.speed * dt;
      if (machine.dock > 0) {
        const { straight, teeth, gap, scale } = FINAL;
        loopPoint(gap + machine.run, straight, teeth, from);
        loopPoint(gap + machine.run + 1, straight, teeth, to);
        linkMatrix(from, to, FRONT, scale, docked).decompose(dockPos, dockRot, dockScale);
        const k = machine.dock === 1 ? 1 : machine.dock < 0.75 ? span(machine.dock, 0, 0.75) * 0.9 : 0.9 + 0.1 * snap((machine.dock - 0.75) * 4);
        const s7 = station(LAST);
        dockPos.set(dockPos.x * scale + s7[0], dockPos.y * scale + s7[1], dockPos.z);
        g.position.lerp(dockPos, k);
        g.quaternion.slerp(dockRot, Math.min(1, k * 1.05));
        g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, scale, k));
      }
    } else {
      machine.dock = machine.speed = 0;
    }
    position.copy(g.position);
  });

  const set = (k: number) => (o: THREE.Object3D | null) => void (parts.current[k] = o);

  return (
    <group ref={group}>
      <mesh ref={set(0)} geometry={plate} material={solid} castShadow receiveShadow />
      <mesh ref={set(1)} geometry={plate} material={solid} castShadow receiveShadow />
      <group ref={set(2)}>
        {[-0.5, 0.5].map((x) => <mesh key={x} geometry={pin} material={solid} position-x={x} castShadow receiveShadow />)}
      </group>
      <group ref={set(3)}>
        {[-0.5, 0.5].map((x) => <mesh key={x} geometry={roller} material={materials().steel} position-x={x} castShadow receiveShadow />)}
      </group>
      <group ref={wires} visible={false}>
        {[OUTER_Z, -OUTER_Z].map((z) => <lineSegments key={z} geometry={edges.plate} material={wire} position-z={z} />)}
        {[-0.5, 0.5].map((x) => <lineSegments key={x} geometry={edges.roller} material={wire} position-x={x} scale={[0.6, 0.6, 2.4]} />)}
      </group>
      {showLabels &&
        anatomy.map((part, k) => (
          <Html key={part.title} position={[k % 2 ? 0.2 : -0.2, k % 2 ? -0.95 : 0.95, [2.76, 0.95, -0.95, -2.76][k]]} center zIndexRange={[5, 0]}>
            <div ref={(el) => { labels.current[k] = el; }} className={`part-label ${k % 2 ? "below" : ""}`} style={{ opacity: 0 }}>
              <strong>{part.title}</strong>
              {part.text}
            </div>
          </Html>
        ))}
    </group>
  );
}
