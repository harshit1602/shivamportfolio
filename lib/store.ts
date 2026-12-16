import { useSyncExternalStore } from "react";
import type { Segment } from "./content";

type UI = {
  active: number;
  segment: Segment;
  company: string | null;
  marketing: boolean;
  /** Shows the gaps Shivam still has to fill. Open the page with ?draft */
  draft: boolean;
  countSolved: boolean;
  skill: number;
  playing: boolean;
  /** Interests: the photo at the front */
  photo: number;
  videoPaused: boolean;
};

const initial: UI = {
  active: 0, segment: "operations", company: null, marketing: false, draft: false,
  countSolved: false, skill: 0, playing: false, photo: 0, videoPaused: false,
};

let ui = initial;
const listeners = new Set<() => void>();

export const getUI = () => ui;

export function setUI(patch: Partial<UI>) {
  const changed = (Object.keys(patch) as (keyof UI)[]).some((k) => ui[k] !== patch[k]);
  if (!changed) return;
  ui = { ...ui, ...patch };
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useUI<T>(select: (s: UI) => T): T {
  return useSyncExternalStore(subscribe, () => select(ui), () => select(initial));
}

/**
 * Per-frame values, read inside the render loop without re-rendering React.
 * t: position in stops (2.5 = halfway from stop 2 to stop 3), smooth: t after easing
 * localTarget: how far the reader is through the current section, local: after easing
 */
export const journey = { t: 0, smooth: 0, local: 0, localTarget: 0, reduced: false };
