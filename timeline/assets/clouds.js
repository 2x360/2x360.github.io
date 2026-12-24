// Shared lighting maps for the two landscapes. A worker generates these
// in memory, so the page never needs to load cloud images or a 3D library.
const layers = [];
const listeners = new Set();
let pending = false;

function accept(pass) {
  const layer = {};
  for (const palette of ["dusk", "day", "night"]) {
    const canvas = document.createElement("canvas");
    canvas.width = pass.width;
    canvas.height = pass.height;
    const ctx = canvas.getContext("2d");
    const pixels = ctx.createImageData(pass.width, pass.height);
    pixels.data.set(pass[palette]);
    ctx.putImageData(pixels, 0, 0);
    layer[palette] = canvas;
  }
  layers.push(layer);
  for (const redraw of listeners) redraw();
  if (layers.length === 3) listeners.clear();
}

export function onCloudsReady(redraw) {
  if (layers.length === 3) return;
  listeners.add(redraw);
  if (pending) return;
  pending = true;
  // A restricted webview can block workers. Keep the rest of the sky usable.
  try {
    const worker = new Worker(new URL("./cloud-worker.js", import.meta.url), {
      type: "module",
    });
    worker.onmessage = ({ data }) => accept(data);
    worker.onerror = () => listeners.clear();
  } catch {
    listeners.clear();
  }
}

// Center x, baseline, width, vertical scale, layer, opacity, drift speed.
const formations = [
  [0.05, 0.274, 0.51, 0.84, 0, 0.78, 1],
  [0.216, 0.335, 0.275, 0.55, 2, 0.59, 2],
  [0.665, 0.441, 0.26, 0.52, 2, 0.69, 2],
  [0.977, 0.381, 0.56, 0.78, 1, 0.89, 1],
  [0.921, 0.447, 0.27, 0.55, 0, 0.78, 2],
  [0.43, 0.575, 0.32, 0.31, 2, 0.45, 1],
];
const shore = [
  [0.12, 0.56, 0.42, 0.56, 0, 0.56, 0],
  [0.41, 0.6, 0.34, 0.35, 2, 0.6, 0],
  [0.89, 0.5, 0.55, 0.72, 1, 0.65, 0],
];

export function drawClouds(ctx, w, h, angle, day, night, lake = false) {
  const narrow = Math.max(0, Math.min(1, (1.32 - w / h) * 1.7));
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  const blend = day + night;
  for (const [u, v, size, aspect, index, alpha, speed] of lake
    ? shore
    : formations) {
    const layer = layers[index];
    if (!layer) continue;
    const width = Math.min(w * size * (1 + 0.94 * narrow), h * 1.06);
    const height = (width / 3) * aspect;
    const drift =
      0.034 * Math.sin(angle * speed) + 0.018 * Math.sin(angle * 3 + index);
    const left = w * (u + (lake ? 0 : drift)) - width / 2;
    const top =
      h * (v + (lake ? 0 : narrow * (v - 0.28) * 0.52)) - height * 0.83;
    ctx.save();
    if (u > 0.5 && index === 2) {
      ctx.translate(2 * left + width, 0);
      ctx.scale(-1, 1);
    }
    const strength = alpha * (1 - night * 0.52) * (1 - 0.28 * narrow);
    if (blend < 1) {
      ctx.globalAlpha = strength * (1 - blend);
      ctx.drawImage(layer.dusk, left, top, width, height);
    }
    if (blend > 0) {
      ctx.globalAlpha = strength * blend;
      ctx.drawImage(layer[day ? "day" : "night"], left, top, width, height);
    }
    ctx.restore();
  }
  ctx.restore();
}
