"use client";

import { useEffect } from "react";
import { companies, zones } from "@/lib/content";
import { photoAt } from "@/lib/interests";
import { getUI, journey, setUI, useUI } from "@/lib/store";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Turns scroll position into a position on the journey, and runs playback. */
export function Journey() {
  const playing = useUI((s) => s.playing);

  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>("[data-stop]")];
    let spans: [number, number][] = [];
    journey.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const compute = () => {
      const half = innerHeight / 2;
      const c = scrollY + half;
      const last = spans.length - 1;
      let t = 0;
      let local = 0;
      spans.forEach(([a, b], i) => {
        if (c < a) return;
        const next = spans[i + 1];
        t = next && c > b ? i + clamp((c - b) / (next[0] - b)) : i;
        // The first section starts, and the last one ends, half a screen in.
        const start = i === 0 ? a + half : a;
        const end = i === last ? b - half : b;
        local = clamp((c - start) / Math.max(1, end - start));
      });
      const at = Math.round(t);
      journey.t = journey.reduced ? at : t;
      // In the second half of a gap the next section has not started yet.
      journey.localTarget = at > Math.floor(t) ? 0 : local;
      setUI({ active: at });
      if (zones[at].id === "interests") setUI({ photo: Math.round(photoAt(journey.localTarget)) });
      const root = document.documentElement;
      root.style.setProperty("--t", String(t));
      root.style.setProperty("--clip", `${scrollY}px`);
      root.dataset.zone = zones[at].id;
    };
    const measure = () => {
      spans = els.map((el) => {
        const r = el.getBoundingClientRect();
        return [r.top + scrollY, r.bottom + scrollY];
      });
      compute();
    };

    measure();
    journey.smooth = journey.t;
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    addEventListener("scroll", compute, { passive: true });
    addEventListener("resize", measure);

    const query = new URLSearchParams(location.search);
    const code = query.get("for")?.toLowerCase() ?? "";
    if (Object.hasOwn(companies, code)) setUI({ company: companies[code] });
    if (query.get("view") === "marketing") setUI({ marketing: true });
    if (query.has("draft")) setUI({ draft: true });

    return () => {
      ro.disconnect();
      removeEventListener("scroll", compute);
      removeEventListener("resize", measure);
      delete document.documentElement.dataset.zone;
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    let y = scrollY;
    const stop = () => setUI({ playing: false });
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Slow enough to read at a stop, quicker between stops.
      const between = Math.abs(journey.t - Math.round(journey.t)) > 0.02;
      y += innerHeight * (between ? 0.42 : 0.17) * dt;
      scrollTo(0, y);
      if (!getUI().playing || y >= document.documentElement.scrollHeight - innerHeight - 1) return stop();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", "Escape"].includes(e.key)) stop();
    };
    addEventListener("wheel", stop, { passive: true });
    addEventListener("touchmove", stop, { passive: true });
    addEventListener("hashchange", stop);
    addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("wheel", stop);
      removeEventListener("touchmove", stop);
      removeEventListener("hashchange", stop);
      removeEventListener("keydown", onKey);
    };
  }, [playing]);

  return null;
}
