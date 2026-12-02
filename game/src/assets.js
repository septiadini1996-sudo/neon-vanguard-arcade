// LAST LIGHT HARBOUR - assets.js
// The harbour's paintings: four generated canvases the game draws
// itself from - the storm cloud-sea for the open board (the old storm
// water, regraded in v8 until it reads as cloud banks over indigo
// shadow: this harbour floats, and its sea is weather), the Runaway
// Barge and the Drowned Admiral as their own portraits, and the
// lamplit quay
// behind the catalogue - and, since v6, six painted craft cut from
// their sheets on black and keyed to alpha: the keeper's own skiff,
// the drift raft, the rogue dinghy, the smuggler skiff, the drifting
// mine and the waterspout, so the cast stands in the same painted
// medium as the sea they sail. They load once, up front; until one is
// ready the renderer falls back to the plain board and the vector
// sprites, so the game never waits on a picture and never breaks
// without one.

const FILES = {
  waves: './assets/waves.jpg',
  barge: './assets/boss-barge.jpg',
  admiral: './assets/boss-admiral.jpg',
  quay: './assets/quay-menu.jpg',
  skiff: './assets/sprite-skiff.png',
  raft: './assets/sprite-raft.png',
  dinghy: './assets/sprite-dinghy.png',
  smuggler: './assets/sprite-smuggler.png',
  mine: './assets/sprite-mine.png',
  spout: './assets/sprite-spout.png',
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

// A decoded painted craft, same contract as painting().
export function sprite(name) {
  return painting(name);
}
