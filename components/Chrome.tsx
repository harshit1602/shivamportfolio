"use client";

import type { CSSProperties } from "react";
import { person, zones } from "@/lib/content";
import { setUI, useUI } from "@/lib/store";

const NAV = ["about", "experience", "skills", "education", "achievements", "interests", "contact"];

export function Header() {
  const active = useUI((s) => s.active);
  // Keka and HP Gas are both "Experience" in the menu.
  const current = zones[active].id === "hp-gas" ? "experience" : zones[active].id;
  return (
    <header className="site-header" style={{ color: zones[active].ink, "--floor": zones[active].floor } as CSSProperties}>
      <a href="#home" className="text-[1.1rem] font-semibold">{person.name}</a>
      <nav aria-label="Sections" className="hidden lg:block">
        <ul className="flex gap-5 xl:gap-7">
          {NAV.map((id) => (
            <li key={id}>
              <a href={`#${id}`} className="nav-link" aria-current={current === id ? "true" : undefined}>
                {zones.find((z) => z.id === id)!.nav}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <a href={person.cv} download className="btn btn-line btn-small">Download CV</a>
    </header>
  );
}

const LINK = "M14 4a10 10 0 0 1 8.6 5c2.4 1.6 8.4 1.6 10.8 0a10 10 0 1 1 0 10c-2.4-1.6-8.4-1.6-10.8 0A10 10 0 1 1 14 4z";

/** Progress as a chain: each section adds a link, and the last one is the missing one. */
export function ChainProgress() {
  const active = useUI((s) => s.active);
  const playing = useUI((s) => s.playing);
  return (
    <div className="progress" style={{ color: zones[active].ink }}>
      <button type="button" className="play" aria-label={playing ? "Pause the story" : "Play the story"} onClick={() => setUI({ playing: !playing })}>
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <path d={playing ? "M3 2h4v12H3zM9 2h4v12H9z" : "M3 1.5v13l11-6.5z"} fill="currentColor" />
        </svg>
        <span className="play-label">{playing ? "Pause" : "Play"}</span>
      </button>
      <svg viewBox="0 0 280 28" className="hidden h-6 sm:block" aria-hidden="true">
        {zones.map((z, i) => (
          <path
            key={z.id}
            d={LINK}
            transform={`translate(${i * 28 - 3} 0)`}
            fill={i === active ? "#ff4316" : "none"}
            stroke={i === active ? "#ff4316" : "currentColor"}
            strokeWidth="1.5"
            opacity={i <= active ? 1 : 0.35}
          />
        ))}
      </svg>
    </div>
  );
}
