// Precomputed optical depth doubles as a low-cost shadow map. No GPU
// readback or per-frame volume marching is needed to shade the valley.
const banks = [];
const listeners = new Set();
const tau = Math.PI * 2;
let pending = false;

function surface(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas;
}
function accept(pass) {
  const { width, height, index, pose, poses } = pass;
  const bank = (banks[index] ??= {
    frames: [],
    map: surface(width, height),
    stamp: -1,
  });
  const frame = { alpha: new Uint8Array(width * height) };
  for (let i = 0; i < frame.alpha.length; i++)
    frame.alpha[i] = pass.dusk[i * 4 + 3];
  for (const key of ["dusk", "day", "night"]) {
    const canvas = surface(width, height);
    const ctx = canvas.getContext("2d");
    const pixels = ctx.createImageData(width, height);
    pixels.data.set(pass[key]);
    ctx.putImageData(pixels, 0, 0);
    frame[key] = canvas;
  }
  bank.frames.push(frame);
  if (pose === 0) {
    for (const redraw of listeners) redraw();
    if (index === 2) listeners.clear();
  }
  if (pose === poses - 1) bank.ready = performance.now();
}
export function onCloudsReady(redraw) {
  if (banks.length === 3) return;
  listeners.add(redraw);
  if (pending) return;
  pending = true;
  try {
    const worker = new Worker(
      new URL("./cloud-worker.js?v=2", import.meta.url),
      { type: "module" },
    );
    worker.onmessage = ({ data }) => accept(data);
    worker.onerror = () => listeners.clear();
    worker.postMessage({
      animate:
        !!document.querySelector("#home .sky") &&
        !matchMedia("(prefers-reduced-motion:reduce)").matches,
      compact: matchMedia("(max-width:800px)").matches,
    });
  } catch {
    listeners.clear();
  }
}

// Premultiplied blending keeps thin edges transparent and solid centers
// opaque. Only rebuild the small maps at 12 Hz. Drift remains continuous.
function shade(bank, index, angle, day, night) {
  const stamp = Math.floor((angle * 1440) / tau);
  if (stamp === bank.stamp) return;
  bank.stamp = stamp;
  const { map, frames } = bank;
  const ctx = map.getContext("2d");
  const amount = bank.ready
    ? Math.min(1, (performance.now() - bank.ready) / 1600)
    : 0;
  const t = frames.length * (((angle * (3 + index)) / tau) % 1);
  const i = Math.floor(t),
    u = t - i;
  const mix = u * u * (3 - 2 * u);
  const weights = (bank.weights = new Float32Array(frames.length));
  weights[0] = 1 - amount;
  weights[i] += amount * (1 - mix);
  weights[(i + 1) % frames.length] += amount * mix;
  ctx.clearRect(0, 0, map.width, map.height);
  ctx.globalCompositeOperation = "lighter";
  for (let p = 0; p < weights.length; p++) {
    if (!weights[p]) continue;
    const frame = frames[p];
    const blend = day + night;
    if (blend < 1) {
      ctx.globalAlpha = weights[p] * (1 - blend);
      ctx.drawImage(frame.dusk, 0, 0);
    }
    if (blend > 0) {
      ctx.globalAlpha = weights[p] * blend;
      ctx.drawImage(day ? frame.day : frame.night, 0, 0);
    }
  }
}

function density(bank, u, v) {
  const { width, height } = bank.map;
  const x = u * (width - 1),
    y = v * (height - 1);
  const col = Math.floor(x),
    row = Math.floor(y);
  const k = row * width + col;
  const dx = x - col,
    dy = y - row;
  let value = 0;
  for (let i = 0; i < bank.weights.length; i++) {
    const a = bank.frames[i].alpha;
    value +=
      bank.weights[i] *
      ((a[k] * (1 - dx) + a[k + 1] * dx) * (1 - dy) +
        (a[k + width] * (1 - dx) + a[k + width + 1] * dx) * dy);
  }
  return value / 255;
}

// Sample narrow strips across the visible solar disc. Each strip lights
// a different shaft, so the gaps between clouds move across the forest.
function shadow(bank, left, top, w, h, opacity, flipped, sun) {
  const { x, y, radius, rays } = sun;
  if (
    Math.abs(x - left - w / 2) > w / 2 + radius ||
    Math.abs(y - top - h / 2) > h / 2 + radius
  )
    return;
  for (let i = 0; i < rays.length; i++) {
    const horizontal = 1 - (2 * (i + 0.5)) / rays.length;
    const u = (x + radius * horizontal - left) / w;
    if (u <= 0 || u >= 1) continue;
    const span = radius * Math.sqrt(1 - horizontal * horizontal);
    let blocked = 0;
    for (let j = -3; j <= 3; j++) {
      const v = (y + j * span * 0.31 - top) / h;
      if (v > 0 && v < 1) blocked += density(bank, flipped ? 1 - u : u, v);
    }
    rays[i] *= 1 - (opacity * blocked) / 7;
  }
}

// Banks wrap outside both edges. Wind carries high and low clouds at
// different speeds, completing whole passes over each two-minute cycle.
const formations = [
  [0.05, 0.274, 0.51, 0.84, 0, 0.78, 1],
  [0.216, 0.335, 0.275, 0.55, 2, 0.59, 1],
  [0.54, 0.455, 0.26, 0.52, 2, 0.67, 2],
  [0.977, 0.381, 0.56, 0.78, 1, 0.89, 1],
  [0.625, 0.542, 0.305, 0.74, 0, 0.88, 2],
  [0.32, 0.576, 0.32, 0.39, 2, 0.51, 1],
  [0.49, 0.19, 0.34, 0.69, 1, 0.45, 1],
  [-0.18, 0.41, 0.34, 0.63, 1, 0.77, 2],
];
const shore = [
  [0.12, 0.56, 0.42, 0.56, 0, 0.56, 0],
  [0.41, 0.6, 0.34, 0.35, 2, 0.6, 0],
  [0.89, 0.5, 0.55, 0.72, 1, 0.65, 0],
];
export function drawClouds(
  ctx,
  w,
  h,
  angle,
  day,
  night,
  lake = false,
  sun = null,
) {
  const narrow = Math.max(0, Math.min(1, (1.32 - w / h) * 1.7));
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  for (const [u, v, size, aspect, index, alpha, speed] of lake
    ? shore
    : formations) {
    const bank = banks[index];
    if (!bank) continue;
    const width = Math.min(w * size * (1 + 0.7 * narrow), h * 1.06);
    const height = (width / 3) * aspect;
    const period = 1 + width / w + 0.04;
    const x = lake
      ? u
      : ((u + (period - 1) * 0.5 + (period * speed * angle) / tau) % period) -
        (period - 1) * 0.5;

    const left = w * x - width / 2;
    if (left > w || left + width < 0) continue;
    const lift = lake
      ? 0
      : narrow * (v - 0.28) * 0.52 +
        0.013 * Math.sin(angle * (speed + index + 1) + u * 10);
    const top = h * (v + lift) - height * 0.83;
    const flipped = u > 0.5 && index === 2;
    const strength = alpha * (1 - night * 0.48) * (1 - 0.18 * narrow);
    if (!lake) shade(bank, index, angle, day, night);
    if (sun) shadow(bank, left, top, width, height, strength, flipped, sun);
    ctx.save();
    if (flipped) {
      ctx.translate(2 * left + width, 0);
      ctx.scale(-1, 1);
    }
    ctx.globalAlpha = strength;
    ctx.drawImage(
      lake ? bank.frames[0].dusk : bank.map,
      left,
      top,
      width,
      height,
    );
    ctx.restore();
  }
  ctx.restore();
}
