"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { goToPhoto, photoAt, photos } from "@/lib/interests";
import { getUI, journey, setUI, useUI } from "@/lib/store";
import { Chain } from "./Chain";
import { materials } from "./materials";
import { sprocket, sprocketRadius } from "./parts";
import { near, progress, station } from "./stage";

const I = 7;
const TEETH = 38;
const R = sprocketRadius(TEETH);
const WHEEL_Y = 3.35;
const FRAME_TOP = -1.3;
const STEP = (Math.PI * 2) / photos.length;
const UP = new THREE.Vector3(0, 1, 0);

/** Every print has about the same area, whatever its shape. */
const sizes = photos.map(({ ratio }) => {
  const h = Math.min(5.1, Math.sqrt(18.5 / ratio));
  return { w: h * ratio, h };
});

const ring = (pin: number, out: THREE.Vector3) => {
  const a = (pin / TEETH) * Math.PI * 2;
  out.set(Math.cos(a) * R, 0, Math.sin(a) * R);
};

/** An overhead conveyor: a big chain wheel lying flat, with the photos hanging from it. */
export function InterestsStation() {
  const m = materials();
  const root = useRef<THREE.Group>(null);
  const wheel = useRef<THREE.Group>(null);
  const hangers = useRef<(THREE.Group | null)[]>([]);
  const video = useRef<HTMLVideoElement | null>(null);
  const last = useRef(0);
  const swing = useRef({ tilt: 0, speed: 0 });
  // Pictures start loading one stop early
  const close = useUI((s) => s.active >= I - 1);
  const geometry = useMemo(() => sprocket(TEETH, 0.34).rotateX(Math.PI / 2), []);
  const prints = useMemo(() => photos.map(() => new THREE.MeshBasicMaterial({ color: "#20262a" })), []);
  const loaded = useRef(photos.map(() => false));

  useEffect(() => {
    if (!close) return;
    const show = (i: number, map: THREE.Texture) => {
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      prints[i].map = map;
      prints[i].needsUpdate = true;
      loaded.current[i] = true;
    };
    const loader = new THREE.TextureLoader();
    photos.forEach((photo, i) => {
      if (loaded.current[i]) return;
      loader.load(photo.src, (t) => {
        if (!loaded.current[i]) show(i, t);
      });
      if (!photo.video) return;
      const el = document.createElement("video");
      Object.assign(el, { src: photo.video, muted: true, loop: true, playsInline: true, preload: "auto" });
      // The still stays up until the video really plays
      el.addEventListener("playing", () => show(i, new THREE.VideoTexture(el)), { once: true });
      video.current = el;
    });
  }, [close, prints]);

  useEffect(() => () => video.current?.pause(), []);

  useFrame((_, delta) => {
    if (!root.current || !wheel.current) return;
    const here = near(I);
    root.current.visible = here;

    const turn = photoAt(progress(I));
    const el = video.current;
    if (el) {
      const front = here && Math.abs(journey.smooth - I) < 0.3 && photos[Math.round(turn)].video;
      const play = !!front && !getUI().videoPaused && !document.hidden;
      if (play && el.paused) el.play().catch(() => {});
      else if (!play && !el.paused) el.pause();
    }
    if (!here) return;

    const dt = Math.max(0.001, Math.min(delta, 0.05));
    // The prints swing out as the wheel turns and settle when it stops
    const rate = THREE.MathUtils.clamp((turn - last.current) / dt, -4, 4);
    last.current = turn;
    const s = swing.current;
    s.speed += ((journey.reduced ? 0 : Math.abs(rate) * -0.09) - s.tilt) * 38 * dt - s.speed * 4.2 * dt;
    s.tilt += s.speed * dt;

    wheel.current.rotation.y = -turn * STEP;
    hangers.current.forEach((h, i) => {
      if (!h) return;
      const away = Math.abs(THREE.MathUtils.euclideanModulo(i - turn + 3, photos.length) - 3);
      h.rotation.x = s.tilt;
      h.rotation.z = s.tilt * 0.25 * Math.sign(rate || 1);
      if (loaded.current[i]) prints[i].color.setScalar(1 - Math.min(1, away) * 0.45);
    });
  });

  return (
    <group ref={root} position={station(I)}>
      <group ref={wheel} position={[0, WHEEL_Y, -R]}>
        <mesh geometry={geometry} material={m.brass} castShadow receiveShadow />
        <mesh material={m.darkSteel} position-y={4}><cylinderGeometry args={[0.55, 0.55, 9, 36]} /></mesh>
        <mesh material={m.steel}><cylinderGeometry args={[1.1, 1.2, 0.9, 40]} /></mesh>
        <Chain count={TEETH} material={m.steel} inner={m.darkSteel} place={ring} facing={UP} />
        {photos.map((photo, i) => {
          const { w, h } = sizes[i];
          return (
            <group key={photo.id} rotation-y={i * STEP}>
              <group
                ref={(g) => { hangers.current[i] = g; }}
                position={[0, -0.4, R]}
                onClick={(e) => {
                  e.stopPropagation();
                  if (photo.video && getUI().photo === i) setUI({ videoPaused: !getUI().videoPaused });
                  else goToPhoto(i);
                }}
              >
                <mesh material={m.steel} position-y={FRAME_TOP / 2}><cylinderGeometry args={[0.07, 0.07, -FRAME_TOP, 14]} /></mesh>
                <mesh material={m.darkSteel} position-y={FRAME_TOP} castShadow><boxGeometry args={[w * 0.5, 0.2, 0.3]} /></mesh>
                <group position-y={FRAME_TOP - 0.1 - h / 2}>
                  <mesh material={m.steel} castShadow><boxGeometry args={[w + 0.18, h + 0.18, 0.12]} /></mesh>
                  {[0, Math.PI].map((ry) => (
                    <group key={ry} rotation-y={ry}>
                      <mesh position-z={0.066} material={prints[i]}><planeGeometry args={[w, h]} /></mesh>
                    </group>
                  ))}
                </group>
              </group>
            </group>
          );
        })}
      </group>
    </group>
  );
}
