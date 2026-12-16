"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const World = dynamic(() => import("./world/World"), { ssr: false });

function hasWebGL() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

/** Brings in the 3D once the lettering font is ready. Without WebGL the coloured page stands alone. */
export function WorldLoader() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!hasWebGL()) return;
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-archivo").split(",")[0];
    document.fonts.load(`700 100px ${family}`).finally(() => setReady(true));
    return () => void delete document.documentElement.dataset.webgl;
  }, []);
  return <div className="world" aria-hidden="true">{ready && <World />}</div>;
}
