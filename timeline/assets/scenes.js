import { drawClouds, onCloudsReady } from "./clouds.js?v=2";
// Fixed seeds keep the scenery stable through resizes and tab changes.
function random(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function tools(canvas) {
  const ctx = canvas.getContext("2d");
  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
  }
  function wash(y, height, colors) {
    const grad = ctx.createLinearGradient(0, y, 0, y + height);
    colors.forEach((color, i) =>
      grad.addColorStop(i / (colors.length - 1), color),
    );
    return grad;
  }
  function glow(x, y, r, color) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color.slice(0, 7) + "00");
    box(x - r, y - r, r * 2, r * 2, grad);
  }
  return { ctx, box, wash, glow };
}

// Pixel illustrations at a common resolution. Scale with nearest-neighbour sampling.
export function illustrate(canvas, index) {
  const { ctx, box, wash, glow } = tools(canvas);
  const rand = random(119 + index);
  const tint = ["#ffb965", "#84e2c4", "#bba5ff"][index];
  glow(72, 36, 41, tint + "23");
  for (let n = 0; n < 53; n++) {
    const x = 12 + rand() * 120,
      y = 6 + rand() * 59;
    box(x, y, 1, 1, tint + "59");
    if (n % 13 === 0) {
      box(x - 2, y, 5, 1, tint + "8c");
      box(x, y - 2, 1, 5, tint + "a0");
      box(x, y, 1, 1, "#fffcea");
    }
  }
  if (index === 0) {
    // Feather with amber barbs and a bright quill.
    for (let i = 0; i < 12; i++) {
      const y = 23 + rand() * 35;
      box(
        17 + rand() * 29,
        y,
        5 + rand() * 26,
        1,
        i % 3 ? "#f2935060" : "#ffce86a0",
      );
    }
    for (let k = 0; k < 50; k++) {
      const x = 48 + k,
        y = 59 - k;
      const v = k / 50;
      const width = Math.sin(Math.PI * Math.pow(v, 1.45)) ** 0.72;
      const left = k === 12 || k === 13 || k === 28 ? 0.48 : 1;
      const right = k === 19 || k === 33 ? 0.36 : 1;
      for (
        let j = -Math.floor(width * 10 * left);
        j <= width * 8 * right;
        j++
      ) {
        const c =
          j < -width * 8
            ? "#ffe9af"
            : j < -3
              ? "#ffbc60"
              : j < 0
                ? "#ee8841"
                : j === 0
                  ? "#fff6d6"
                  : j < 3
                    ? "#be522d"
                    : j > width * 6
                      ? "#ffb460"
                      : "#f78732";
        box(x + j, y + j, 2, 2, c);
      }
    }
    for (let i = 0; i < 43; i++)
      box(46 + i, 61 - i, 2, 2, i < 31 ? "#fff1bb" : "#ffe3a2");
  } else if (index === 1) {
    // Viewfinder around a floating slice of a spruce biome.
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        box(u < 0 ? 33 : 101, v < 0 ? 10 : 60, 11, 2, "#b2f5dd");
        box(u < 0 ? 33 : 110, v < 0 ? 10 : 52, 2, 10, "#b2f5dd");
      }
    for (let i = 0; i < 44; i++) {
      const d = i < 22 ? i : 43 - i;
      const y = Math.floor(d / 2);
      box(i + 50, 34 - y, 1, 2 * y + 2, "#9ad985");
      for (let j = 0; j < 15; j++) {
        const rock = j > 2 + rand() * 4;
        const shades = rock
          ? i < 22
            ? ["#915342", "#ad654c", "#784139"]
            : ["#543545", "#673e40", "#432e3c"]
          : i < 22
            ? ["#64ad56", "#77bf56", "#83ca54"]
            : ["#2a7656", "#347c54", "#4c9559"];
        box(i + 50, 35 + y + j, 1, 1, shades[Math.floor(rand() * 3)]);
      }
      box(i + 50, 34 + y, 1, 1, i < 22 ? "#d4ef86" : "#6cbf6c");
      for (let j = 0; j < y * 0.24; j++)
        box(i + 50, 34 - y + rand() * y * 1.8, 1, 1, "#6abb66");
    }
    for (const [x, y, s] of [
      [61, 35, 2],
      [80, 34, 3],
      [70, 38, 4],
    ]) {
      box(x - 1, y - s * 4, 3, 4 * s, "#683c32");
      for (let i = 0; i < 4; i++) {
        const a = 1 + i * 0.53;
        box(x - a * s, y - (7 - i * 1.55) * s, 2 * a * s, 1.2 * s, "#1d5944");
        box(x - a * s, y - (7 - i * 1.55) * s, a * s, 1.05 * s, "#30855a");
        box(x - a * s, y - (7 - i * 1.55) * s, a * s, 1, "#83c977");
      }
      box(x - 1, y - s * 8, 3, s, "#74be72");
    }
  } else {
    // Stacked frames showing a higher-resolution mountain sunset.
    for (let i = 0; i < 3; i++) {
      const x = 32 + i * 8,
        y = 8 + i * 6;
      box(x, y, 64, 39, ["#645798", "#a496ea", "#ecddff"][i]);
      box(
        x + 2,
        y + 2,
        60,
        35,
        [
          "#212342",
          "#40346a",
          wash(y, 33, ["#453772", "#a662a0", "#ff916c", "#ffda8d"]),
        ][i],
      );
      if (i < 2) continue;
      for (let j = 0; j < 24; j++)
        box(x + 3 + rand() * 55, y + 3 + rand() * 10, 1, 1, "#fff9");
      glow(x + 41, y + 18, 14, "#ffaf54");
      box(x + 37, y + 14, 8, 8, "#fff1b7");
      for (let j = 0; j < 60; j++) {
        const dy = Math.abs(j - 33);
        const back = Math.round(12 + dy * 0.36 + 3 * Math.sin(j * 0.27));
        box(x + j + 2, y + 37 - back, 1, back, "#805283");
        const front = Math.round(4 + dy * 0.42 + 2 * Math.sin(j * 0.22));
        box(x + j + 2, y + 37 - front, 1, front, "#342852");
      }
    }
    box(99, 50, 17, 3, "#faeaff");
    box(106, 43, 3, 17, "#faeaff");
    box(104, 48, 7, 7, "#fff");
  }
}

// Long, translucent bands of light behind the editor.
function aurora(canvas, stars) {
  const { ctx, box } = tools(canvas);
  const sky = tools(stars);
  const w = canvas.width,
    h = canvas.height;
  const rand = random(1912);
  for (let i = 0; i < w; i += 2) {
    const u = i / w;
    const y =
      h *
      (0.48 +
        0.17 * Math.sin(5.7 * u - 1) +
        0.035 * Math.sin(24 * u) +
        0.04 * Math.cos(14 * u));
    const height = h * (0.25 + 0.09 * Math.sin(11 * u) + rand() * 0.054);
    const ridge = ctx.createLinearGradient(0, y - height, 0, y + 0.16 * h);
    const warm = (1 - Math.cos(Math.PI * u)) * 0.5;
    const color = [105 + 113 * warm, 151 - 22 * warm, 255 - 124 * warm]
      .map(Math.round)
      .join(",");
    for (const [p, a] of [
      [0, 0],
      [0.56, 0.18],
      [0.71, 0.52],
      [0.8, 0.17],
      [1, 0],
    ])
      ridge.addColorStop(p, "rgba(" + color + "," + a + ")");
    ctx.globalAlpha = 0.7 + rand() * 0.3;
    box(i, y - height, 2, height + 0.16 * h, ridge);
    // A thinner fold catches the light above the main curtain.
    const crest = y - h * (0.092 + 0.074 * Math.sin(u * 12 + 1.2));
    const veil = ctx.createLinearGradient(
      0,
      crest - height * 0.55,
      0,
      crest + h * 0.052,
    );
    veil.addColorStop(0, "rgba(" + color + ",0)");
    veil.addColorStop(0.68, "rgba(" + color + ",0.11)");
    veil.addColorStop(0.8, "rgba(" + color + ",0.28)");
    veil.addColorStop(1, "rgba(" + color + ",0)");
    box(i, crest - height * 0.55, 2, height * 0.55 + h * 0.052, veil);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < (w * h) / 4600; i++) {
    const x = rand() * w,
      y = rand() * h;
    sky.ctx.globalAlpha = rand() * 0.75;
    if (i % 19 === 0) sky.glow(x, y, 6, "#afdbffad");
    sky.box(x, y, rand() > 0.9 ? 2 : 1, 1, "#eaeaff");
  }
  ctx.globalAlpha = 1;
}

// The install guide overlooks a lake at blue hour, with a cabin on the near bank.
export function lake(canvas, moving = false) {
  let { ctx, box, wash, glow } = tools(canvas);
  const w = canvas.width,
    h = canvas.height;
  const rand = random(927);
  const horizon = Math.floor(h * 0.75);
  const scale = Math.min(w / 360, h / 195);
  const cabinX = Math.floor(w * (w / h > 1.5 ? 0.236 : 0.41));
  const water = wash(horizon, h - horizon, [
    "#ac7379",
    "#6d587c",
    "#343455",
    "#131c34",
    "#080e1b",
  ]);
  box(
    0,
    0,
    w,
    horizon,
    wash(0, horizon, ["#0b111f", "#1d3157", "#54527b", "#c37380", "#ffbb73"]),
  );
  glow(cabinX, horizon, h * 0.64, "#ff975468");
  for (let i = 0; i < (w * h) / 450; i++) {
    box(
      rand() * w,
      rand() * h * 0.56,
      1,
      1,
      rand() < 0.76 ? "#edf9ff70" : "#fffce5ce",
    );
  }
  drawClouds(ctx, w, h, 0, 0, 0, true);
  function fir(x, y, s, c) {
    box(x, y - s * 11, s, s * 12, c);
    for (let j = 0; j < 4; j++) {
      const r = (1.1 + j * 0.63) * s;
      box(x - r, y - s * (10 - j * 2.2), 2 * r + s, s * 1.75, c);
      box(x - r * 0.5, y - s * (10.6 - j * 2.2), r + s, s, c);
    }
  }
  for (let i = 0; i < 4; i++) {
    const c = ["#ae6570", "#754e69", "#44395a", "#202743"][i];
    for (let x = 0; x < w; x++) {
      const f = x / w;
      const ridge =
        0.52 +
        i * 0.057 +
        0.056 * Math.sin(f * 7 + i * 0.93) +
        0.03 * Math.cos(f * 17 + i) +
        0.014 * Math.sin(f * 43 + i * 0.5);
      const y = Math.min(horizon, Math.floor(h * (ridge + rand() * 0.012)));
      box(x, y, 1, horizon - y + 1, c);
      if (i >= 2 && rand() < 0.28) fir(x, y, (rand() + 0.25) * scale * 0.5, c);
    }
    box(
      0,
      horizon - h * 0.2,
      w,
      h * 0.2,
      wash(horizon - h * 0.2, h * 0.2, ["#ffb89200", "#ffb89249"]),
    );
  }
  box(0, horizon, w, h - horizon, water);
  for (let i = 0; i < w * 2; i++) {
    const x = rand() * w,
      y = horizon + rand() * (h - horizon);
    box(x, y, rand() * 11, 1, rand() < 0.48 ? "#38214233" : "#ed9ca529");
  }
  for (let i = 0; i < (moving ? 0 : 64); i++) {
    const p = rand();
    box(
      cabinX + (rand() - 0.5) * (18 + p * 58) * scale,
      horizon + 3 + p * h * 0.158,
      rand() * 7 * scale,
      1,
      "#ffc67763",
    );
  }
  for (let x = 0; x < w; x++) {
    const diff = (x - cabinX) / scale;
    const y = horizon + 3 + Math.sin(x * 0.043) * 2;
    if (diff < 48) {
      const bank = 6 + Math.max(0, -diff - 18) * 0.34;
      box(x, y - bank, 1, bank + 3, "#101a2a");
      if ((diff < -22 || diff > 18) && rand() < 0.26)
        fir(x, y - bank, (1 + rand() * 2.2) * scale, "#101a2a");
    }
  }
  ctx.save();
  ctx.translate(cabinX, horizon - 2);
  ctx.scale(scale, scale);
  box(-14, -11, 28, 12, "#281c2c");
  for (let j = 0; j < 5; j++) box(-14, -10 + j * 2, 28, 1, "#513038");
  box(9, -20, 3, 11, "#1f1929");
  for (let i = 0; i < 10; i++) {
    box(-17 + i, -11 - i, 34 - i * 2, 1, "#191829");
    box(-12 + i, -11 - i, 18 - i * 2, 1, "#38222a");
    box(-13 + i, -11 - i, 2, 1, "#ffb062");
  }
  for (const x of [-11, 0, 8]) {
    glow(x + 2, -5, 10, "#ff8d2b6e");
    box(x, -8, 5, 5, "#ffb33d");
    box(x + 1, -7, 3, 3, "#fff2a6");
    box(x + 2, -8, 1, 5, "#9b451a");
    box(x, -6, 5, 1, "#9b451a");
  }
  box(-5, -7, 4, 8, "#1c1723");
  for (let j = 0; j < 7; j++)
    box(9 + j * 0.9, -22 - j * 2, 3 + j * 0.3, 2, "#f3dee54a");
  ctx.restore();

  // Keep the dark foreground separate so a ripple can never move a tree.
  const foreground = moving ? document.createElement("canvas") : canvas;
  if (moving) {
    foreground.width = w;
    foreground.height = h;
    ({ ctx, box, wash } = tools(foreground));
  }
  for (let x = 0; x < w; x++) {
    const u = x / w;
    const y =
      h *
      (0.97 -
        0.47 * Math.pow(Math.abs(u * 2 - 1), 4) +
        0.028 * Math.sin(u * 18));
    box(x, y, 1, h, "#080e1b");
    if (rand() < 0.12 && Math.abs(u - 0.46) > 0.27)
      fir(x, y, scale * (1 + rand() * 3.8), "#080e1b");
  }
  box(
    0,
    h * 0.88,
    w,
    h * 0.12,
    wash(h * 0.88, h * 0.12, ["#080e1b00", "#080e1b"]),
  );
  if (!moving) return;
  const view = canvas.getContext("2d");
  const current = river(canvas, horizon, cabinX, scale);
  view.drawImage(foreground, 0, 0);
  return (time) => {
    current(time);
    view.drawImage(
      foreground,
      0,
      horizon,
      w,
      h - horizon,
      0,
      horizon,
      w,
      h - horizon,
    );
  };
}

// Only the strip below the far bank changes. Reflect actual rows of the
// distant shore, spreading the cabin light as ripples approach the viewer.
function river(canvas, horizon, cabinX, scale) {
  const w = canvas.width,
    depth = canvas.height - horizon,
    start = horizon + 8;
  const ctx = canvas.getContext("2d");
  const source = document.createElement("canvas");
  source.width = w;
  source.height = depth * 2;
  source.getContext("2d").drawImage(canvas, 0, depth - horizon);
  const rand = random(920);
  const sparks = Array.from({ length: Math.round(56 * scale) }, () => {
    const distance = rand() ** 1.6;
    return {
      y: Math.floor(distance * depth * 0.68),
      x: cabinX + (rand() - 0.5) * (25 + 56 * distance) * scale,
      length: (1 + rand() * 7) * scale,
      phase: rand() * Math.PI * 2,
      speed: 1.3 + rand() * 1.5,
      alpha: (1 - distance) * (0.35 + 0.6 * rand()),
    };
  });
  return (t) => {
    ctx.save();
    ctx.drawImage(source, 0, depth, w, depth, 0, horizon, w, depth);
    for (let y = 0; y < depth - 8; y++) {
      const p = y / depth;
      const swell = Math.sin(y * 0.61 - t * 1.7);
      const wind = Math.sin(y * 2.38 + t * 2.2 + 0.86 * swell);
      const drift = (1.9 + 9 * p) * scale * (wind + 0.65 * swell);
      const sy =
        depth -
        1 -
        Math.max(0, Math.round(y * 0.94 + (swell + wind) * (1 + p * 3)));
      ctx.globalAlpha = (0.68 - 0.5 * p) * (0.85 + 0.15 * wind);
      ctx.drawImage(source, 0, sy, w, 1, drift, start + y, w, 1);
    }
    ctx.fillStyle = "#ffce82";
    for (const s of sparks) {
      const crest = 0.5 + 0.5 * Math.sin(s.phase + t * s.speed);
      const x =
        s.x +
        scale *
          (4 * Math.sin(t * 1.07 + s.y * 0.45) +
            2 * Math.cos(t * 1.3 + s.phase));
      ctx.globalAlpha = s.alpha * crest * crest;
      ctx.fillRect(x, start + s.y, s.length * (0.45 + crest), 1);
    }
    ctx.restore();
  };
}

function sizeScene(canvas, render, density) {
  let width = 0,
    height = 0;
  const observer = new ResizeObserver(([{ contentRect: box }]) => {
    const scale = Math.min(density, 2048 / box.width, 1440 / box.height);
    const w = Math.round(box.width * scale),
      h = Math.round(box.height * scale);
    if (!w || !h || (width === w && height === h)) return;
    canvas.width = width = w;
    canvas.height = height = h;
    render(canvas);
  });
  observer.observe(canvas);
}
document.querySelectorAll(".illustration").forEach(illustrate);

// One replay-sized block versus 325. Use the blocks themselves to build
// a tiny version of the valley, with the sun at the right-hand ridge.
function storageValley(canvas) {
  const { box } = tools(canvas);
  const rand = random(827);
  const sky = ["#658ce0", "#9faced", "#ecabb5", "#ffba81", "#ffd088"];
  const dusk = ["#a599d2", "#d595ae", "#f9ad87", "#ffcd83", "#ffdc9e"];
  for (let x = 0; x < 65; x++) {
    const distance = Math.abs(x - 51);
    const ridge = Math.round(
      1.2 +
        2.9 * Math.sin(x * 0.044) +
        0.58 * Math.sin(x * 0.45) +
        0.5 * rand(),
    );
    for (let y = 0; y < 5; y++) {
      let color = (distance < 10 - y ? dusk : sky)[y];
      if (y >= ridge) color = y === ridge ? "#878bd2" : "#5675b8";
      if (x === 51 && y === 2) color = "#fff5c3";
      box(x, y, 1, 1, color);
    }
  }
}
storageValley(document.querySelector(".size-track .large"));
// Cache the light filaments once. Shifting narrow strips lets the folds
// travel independently while the background stars stay fixed.
function movingLights(canvas) {
  const ribbons = document.createElement("canvas");
  const stars = document.createElement("canvas");
  let clock = 0;
  const ctx = canvas.getContext("2d");

  function draw() {
    const w = canvas.width,
      h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(stars, 0, 0);
    const strip = Math.ceil(w / 240);
    const t = clock / 1000;
    for (let i = 0; i < w; i += strip) {
      const u = i / w;
      const swell = Math.sin(8 * u + t * 0.32);
      const fold = Math.sin(20 * u - t * 0.43 + 0.82 * swell);
      const offset =
        h *
        (0.085 * swell + 0.029 * fold + 0.012 * Math.sin(41 * u + t * 0.68));
      const span = 1 + 0.075 * Math.sin(13 * u + t * 0.36);
      ctx.globalAlpha = 0.78 + 0.21 * Math.cos(u * 13 + t * 0.57);
      ctx.drawImage(
        ribbons,
        i,
        0,
        strip,
        h,
        i,
        offset + (1 - span) * h * 0.48,
        strip,
        h * span,
      );
    }
    ctx.globalAlpha = 1;
  }
  sizeScene(
    canvas,
    () => {
      const w = canvas.width,
        h = canvas.height;
      ribbons.width = stars.width = w;
      ribbons.height = stars.height = h;
      aurora(ribbons, stars);
      draw();
    },
    0.72,
  );
  animateScene(canvas, (time) => {
    clock = time;
    draw();
  });
}

// Share motion and visibility rules across both illustrated sections.
function animateScene(canvas, draw) {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false,
    clock = 0,
    last,
    request;
  function tick(now) {
    if (now - last >= 1000 / 24 - 1) {
      clock += Math.min(now - last, 100);
      last = now;
      draw(clock);
    }
    request = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(request);
    if (
      !visible ||
      still.matches ||
      document.hidden ||
      document.querySelector("dialog[open]")
    )
      return;
    last = performance.now();
    request = requestAnimationFrame(tick);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  still.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  for (const dialog of document.querySelectorAll("dialog"))
    new MutationObserver(sync).observe(dialog, {
      attributes: true,
      attributeFilter: ["open"],
    });
}
movingLights(document.querySelector("#curtain"));
const shore = document.querySelector("#shore");
let flow;
function paintShore() {
  flow = lake(shore, true);
  flow(0);
}
sizeScene(shore, paintShore, 0.5);
onCloudsReady(paintShore);
animateScene(shore, (time) => flow?.(time / 1000));

// Mirror the lake at the top of the download panel. Only draw while the dialog is open.
const downloads = document.querySelector("#download");
const banner = downloads.querySelector("canvas");
function drawBanner() {
  if (!downloads.open) return;
  const ctx = banner.getContext("2d");
  ctx.save();
  ctx.translate(banner.width, 0);
  ctx.scale(-1, 1);
  lake(banner);
  ctx.restore();
}
new MutationObserver(drawBanner).observe(downloads, {
  attributes: true,
  attributeFilter: ["open"],
});
drawBanner();
onCloudsReady(drawBanner);
