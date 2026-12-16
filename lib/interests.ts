/** Photos on the conveyor, in the order they come round. `ratio` is width divided by height. */
export type Photo = { id: string; src: string; video?: string; ratio: number; label: string; alt: string };

const at = (file: string) => `/interests/${file}`;

export const photos: Photo[] = [
  {
    id: "paragliding", src: at("paragliding.webp"), ratio: 3 / 2, label: "Paragliding",
    alt: "Two people in helmets and paragliding harnesses giving a thumbs up, with an orange canopy and hills behind them",
  },
  {
    id: "paragliding-ready", src: at("paragliding-ready.webp"), ratio: 2 / 3, label: "Ready to fly",
    alt: "The same two people standing in full paragliding gear on a grass field, holding up victory signs",
  },
  {
    id: "backpack", src: at("backpack.webp"), ratio: 3 / 4, label: "On the trek",
    alt: "Seen from behind, looking at a forested hill with a large backpack hung with prayer flags",
  },
  {
    id: "trek", src: at("trek-poster.webp"), video: at("trek.mp4"), ratio: 9 / 16, label: "Trek video",
    alt: "Short video: climbing stone steps with a backpack, then standing on a cloudy hilltop",
  },
  {
    id: "hilltop", src: at("hilltop.webp"), ratio: 3 / 4, label: "In the hills",
    alt: "Standing on a ridge with forested hills and a wide cloudy sky behind",
  },
  {
    id: "garden", src: at("garden.webp"), ratio: 3 / 4, label: "Between climbs",
    alt: "In sunglasses beside a terraced hillside garden full of flowers",
  },
];

export const thumb = (p: Photo) => at(`thumbs/${p.id}.webp`);

/**
 * Share of the section's scroll during which the photos come round.
 * Phones finish earlier, because the text then slides up over the scene.
 */
const range = () => (innerWidth >= 1024 ? [0.18, 0.84] : [0.1, 0.66]);

const ease = (u: number) => {
  // Holds still on each photo, then moves on
  const v = Math.min(1, Math.max(0, (u - 0.24) / 0.52));
  return v * v * v * (v * (v * 6 - 15) + 10);
};

/** Which photo is at the front; 1.5 is halfway from the second to the third. */
export function photoAt(progress: number) {
  const [a, b] = range();
  const raw = Math.min(1, Math.max(0, (progress - a) / (b - a))) * (photos.length - 1);
  const whole = Math.floor(raw);
  return whole + ease(raw - whole);
}

/** Scrolls to the moment a photo is at the front. */
export function goToPhoto(index: number) {
  const section = document.getElementById("interests");
  if (!section) return;
  const [a, b] = range();
  const box = section.getBoundingClientRect();
  const share = a + (index / (photos.length - 1)) * (b - a);
  scrollTo({
    top: box.top + scrollY + box.height * share - innerHeight / 2,
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
  });
}
