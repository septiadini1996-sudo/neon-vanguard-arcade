// LAST LIGHT HARBOUR - assets.js
// The harbour's paintings: four generated canvases the game draws
// itself from - storm water for the open waves, the Runaway Barge and
// the Drowned Admiral as their own portraits, and the lamplit quay
// behind the catalogue. They load once, up front; until one is ready
// the renderer falls back to the plain painted board, so the game
// never waits on a picture and never breaks without one.

const FILES = {
  waves: './assets/waves.jpg',
  barge: './assets/boss-barge.jpg',
  admiral: './assets/boss-admiral.jpg',
  quay: './assets/quay-menu.jpg',
};

const images = {};
const pending = [];

for (const [name, src] of Object.entries(FILES)) {
  const img = new Image();
  img.src = src;
  images[name] = img;
  // decode() alone can stall in a browser that defers off-screen
  // images, so settle on whichever of decode / load / error lands
  // first - a failed painting is a fallback board, never a hang.
  pending.push(new Promise((res) => {
    img.addEventListener('load', () => res(), { once: true });
    img.addEventListener('error', () => res(), { once: true });
    img.decode().then(() => res(), () => res());
  }));
}

// Resolves when every painting has either decoded or failed - the
// screenshot pipeline waits on this, so a shot never catches the
// board half-painted. The timeout keeps a missing file from hanging
// the page: the fallback board simply stays.
export function paintingsReady() {
  return Promise.race([
    Promise.all(pending),
    new Promise((res) => setTimeout(res, 8000)),
  ]);
}

// The decoded painting, or null while it is still on its way (or if
// it never arrived): callers draw their fallback in that case.
export function painting(name) {
  const img = images[name];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}
