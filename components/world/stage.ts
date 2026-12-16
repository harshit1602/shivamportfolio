import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { journey } from "@/lib/store";

export const STATIONS = 9;
export const LAST = STATIONS - 1;
const GAP = 60;
const HEIGHT = [0, 3, -2, -5, 4, 0, 6, 2, 0];
export const station = (i: number): [number, number, number] => [i * GAP, HEIGHT[i], 0];

/** How far through a section the reader is: 0 before it, 1 after it. */
export const progress = (i: number) => {
  if (journey.smooth < i - 0.01) return 0;
  if (journey.smooth > i + 0.01) return 1;
  return journey.local;
};

export const span = (p: number, a: number, b: number) => THREE.MathUtils.smootherstep(p, a, b);
export const near = (i: number) => Math.abs(journey.smooth - i) < 0.8;

/** Shared between the hero link and the final machine. */
export const machine = { dock: 0, speed: 0, run: 0 };

/** Runs only while a station is in view. `p` is scroll progress, `on` grows on arrival. */
export function useStation(i: number, cb: (a: { p: number; time: number; dt: number; on: number }) => void) {
  const time = useRef(0);
  const on = useRef(0);
  useFrame((_, delta) => {
    if (!near(i)) {
      on.current = 0;
      return;
    }
    const dt = Math.min(delta, 0.05);
    time.current += journey.reduced ? 0 : dt;
    const here = Math.abs(journey.smooth - i) < 0.16;
    on.current = journey.reduced ? 1 : THREE.MathUtils.clamp(on.current + (here ? dt * 0.8 : -dt * 1.5), 0, 1);
    cb({ p: journey.reduced ? Math.max(progress(i), 0.6) : progress(i), time: time.current, dt, on: on.current });
  });
}

/** Fast start, hard stop, slight overshoot. */
export const snap = (u: number) => {
  const v = THREE.MathUtils.clamp(u, 0, 1);
  return v === 1 ? 1 : 1 - Math.pow(2, -10 * v) * Math.cos(v * 8);
};

/** Point on a chain loop around two sprockets. `d` is distance in pitches. */
export function loopPoint(d: number, straight: number, teeth: number, out: THREE.Vector3) {
  const R = teeth / (Math.PI * 2);
  const half = teeth / 2;
  const total = straight * 2 + teeth;
  let s = ((d % total) + total) % total;
  if (s < straight) return out.set(-straight / 2 + s, R, 0);
  s -= straight;
  if (s < half) return out.set(straight / 2 + Math.sin(s / R) * R, Math.cos(s / R) * R, 0);
  s -= half;
  if (s < straight) return out.set(straight / 2 - s, -R, 0);
  s -= straight;
  return out.set(-straight / 2 - Math.sin(s / R) * R, -Math.cos(s / R) * R, 0);
}

export const FINAL = { straight: 12, teeth: 12, gap: 6, scale: 1 };
