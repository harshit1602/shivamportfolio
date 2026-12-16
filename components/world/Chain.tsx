"use client";

import { useLayoutEffect, useRef, type Ref } from "react";
import * as THREE from "three";
import { links, linksLight } from "./parts";

const a = new THREE.Vector3();
const b = new THREE.Vector3();
const x = new THREE.Vector3();
const y = new THREE.Vector3();
const z = new THREE.Vector3();
const m = new THREE.Matrix4();
const size = new THREE.Vector3();

export type Place = (pin: number, out: THREE.Vector3) => void;

/** Matrix that lays a link between two pins, its plates facing `facing`. */
export function linkMatrix(from: THREE.Vector3, to: THREE.Vector3, facing: THREE.Vector3, scale: number, out: THREE.Matrix4) {
  x.subVectors(to, from).normalize();
  y.crossVectors(facing, x).normalize();
  z.crossVectors(x, y);
  out.makeBasis(x, y, z).scale(size.setScalar(scale));
  return out.setPosition((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
}

export type ChainHandle = { lay: (place: Place, facing?: (pin: number, out: THREE.Vector3) => void) => void };
const FRONT = new THREE.Vector3(0, 0, 1);
const normal = new THREE.Vector3();

/**
 * A run of roller chain. Even links are outer links, odd ones inner, as on a real chain.
 * `skip` leaves one link out.
 */
export function Chain({ count, scale = 1, material, inner, light, skip, shadow = true, place, facing, ref }: {
  count: number; scale?: number; material: THREE.Material; inner?: THREE.Material; light?: boolean; skip?: number; shadow?: boolean; place?: Place; facing?: THREE.Vector3; ref?: Ref<ChainHandle>;
}) {
  const outerMesh = useRef<THREE.InstancedMesh>(null);
  const innerMesh = useRef<THREE.InstancedMesh>(null);
  const geometry = light ? linksLight() : links();

  const lay: ChainHandle["lay"] = (at, facing) => {
    const meshes = [outerMesh.current, innerMesh.current];
    if (!meshes[0] || !meshes[1]) return;
    for (let i = 0; i < count; i++) {
      at(i, a);
      at(i + 1, b);
      if (facing) facing(i, normal);
      else normal.copy(FRONT);
      linkMatrix(a, b, normal, i === skip ? 0.00001 : scale, m);
      meshes[i % 2]!.setMatrixAt(i >> 1, m);
    }
    for (const mesh of meshes) {
      mesh!.instanceMatrix.needsUpdate = true;
      mesh!.frustumCulled = false;
    }
  };

  const api = useRef<ChainHandle>({ lay });
  api.current.lay = lay;
  useLayoutEffect(() => {
    if (place) api.current.lay(place, facing && ((_, out) => void out.copy(facing)));
    if (typeof ref === "function") ref(api.current);
    else if (ref) ref.current = api.current;
  }, [place, facing, ref, count]);

  return (
    <>
      <instancedMesh ref={outerMesh} args={[geometry.outer, material, Math.ceil(count / 2)]} castShadow={shadow} receiveShadow={shadow} />
      <instancedMesh ref={innerMesh} args={[geometry.inner, inner ?? material, Math.max(1, Math.floor(count / 2))]} castShadow={shadow} receiveShadow={shadow} />
    </>
  );
}

/** Pins spaced exactly one link apart along a curve, starting from `from`. */
export function pinsAlong(curve: THREE.Curve<THREE.Vector3>, count: number, pitch: number) {
  const samples = curve.getPoints(1600);
  const pins = [samples[0].clone()];
  let last = pins[0];
  for (const s of samples) {
    if (pins.length > count) break;
    if (s.distanceTo(last) >= pitch) {
      const p = s.clone().sub(last).setLength(pitch).add(last);
      pins.push(p);
      last = p;
    }
  }
  while (pins.length <= count) pins.push(pins[pins.length - 1].clone().addScaledVector(curve.getTangent(1), pitch));
  return pins;
}
