// Canvas renderer shared by the interactive hero and the empty watch page.
export function createLandscape(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const rgb = (a, b, t) =>
    "rgb(" + a.map((v, i) => Math.round(mix(v, b[i], t))).join(",") + ")";

  let w, h, stars, hills, clouds;
  let time = 16;

  function landscape() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const scale = Math.min(
      devicePixelRatio,
      2048 / box.width,
      1200 / box.height,
    );
    w = canvas.width = Math.round(box.width * scale);
    h = canvas.height = Math.round(box.height * scale);
    // A fixed seed keeps each tree, cloud and star in place when scrubbing.
    let seed = 18387;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    stars = Array.from({ length: Math.round((w * h) / 3900) }, () => [
      rand() * w,
      rand() * 0.59 * h,
      rand(),
      rand(),
    ]);
    clouds = [
      [-0.06, 0.27, 0.16],
      [0.05, 0.34, 0.1],
      [0.12, 0.43, 0.12],
      [-0.04, 0.4, 0.16],
      [0.71, 0.43, 0.06],
      [0.823, 0.35, 0.18],
      [0.89, 0.24, 0.13],
      [0.91, 0.43, 0.13],
      [0.75, 0.475, 0.07],
      [0.19, 0.52, 0.09],
      [0.27, 0.56, 0.065],
      [0.59, 0.56, 0.12],
    ].map(([x, y, len]) => {
      const width = Math.min(w * len, h * 0.58);
      const depth = width * 0.027;
      const tiles = [];
      for (let i = 0; i < 9; i++) {
        tiles.push([
          i * 0.098 * width,
          -Math.floor(rand() * 3) * depth * 0.65,
          (0.1 + rand() * 0.19) * width,
          depth * (0.6 + rand()),
        ]);
      }
      return { x: x * w, y: y * h, tiles };
    });
    // Stepped ridges. More distant layers use finer blocks and lighter atmospheric haze.
    const profiles = [
      [
        0.37, 0.4, 0.49, 0.55, 0.58, 0.64, 0.65, 0.63, 0.68, 0.63, 0.61, 0.62,
        0.59,
      ],
      [
        0.46, 0.49, 0.57, 0.58, 0.65, 0.68, 0.7, 0.68, 0.66, 0.63, 0.67, 0.62,
        0.52,
      ],
      [
        0.52, 0.57, 0.61, 0.67, 0.69, 0.71, 0.75, 0.74, 0.72, 0.68, 0.65, 0.58,
        0.55,
      ],
      [
        0.59, 0.65, 0.71, 0.73, 0.76, 0.76, 0.78, 0.8, 0.76, 0.71, 0.69, 0.66,
        0.61,
      ],
      [
        0.65, 0.71, 0.74, 0.79, 0.82, 0.8, 0.83, 0.84, 0.79, 0.76, 0.73, 0.7,
        0.68,
      ],
      [
        0.77, 0.8, 0.84, 0.88, 0.9, 0.93, 0.91, 0.9, 0.86, 0.85, 0.81, 0.75,
        0.73,
      ],
    ];
    hills = profiles.map((profile, layer) => {
      const path = new Path2D();
      const size = Math.max(
        2,
        Math.round(Math.min(w / 530, h / 220) * (1 + layer * 0.235)),
      );
      const step = (x, y, a, b) =>
        path.rect(Math.round(x), Math.round(y), Math.ceil(a), Math.ceil(b));
      function tree(x, ground, s) {
        const top = ground - s * 14;
        step(x, top, s, 15 * s);
        for (let i = 0; i < 4; i++) {
          const half = (0.84 + i * 0.5) * s,
            y = top + (i * 2.95 + 1) * s;
          step(x - half * 0.55, y, half * 1.1 + s, 1.65 * s);
          step(x - half, y + s, half * 2 + s, s);
          step(x - half * 0.27, y + 1.97 * s, half * 0.54 + s, s * 0.6);
          step(x - half, y + 1.97 * s, s * 0.73, s * 0.42);
          step(x + half, y + 1.97 * s, s * 0.73, s * 0.42);
        }
      }
      for (let x = 0; x < w; x += size) {
        const u = (x / w) * 12;
        const i = Math.floor(u);
        const ridge = mix(profile[i], profile[i + 1], u - i);
        const detail =
          Math.sin(u * 5 + layer) * 0.009 +
          Math.sin(u * 12 + layer * 3) * 0.004 +
          rand() * 0.006;
        const lift = clamp((1.32 - w / h) * 1.7);
        const y =
          Math.round(
            ((ridge + detail + lift * (1 - ridge) * 0.36) * h) / size,
          ) * size;
        step(x, y, size + 1, h - y);
        if (layer > 0 && rand() < 0.32)
          tree(x, y, size * (0.14 + rand() ** 2 * 0.55));
        if (layer === 5 && (u < 1.5 || u > 10.7) && rand() < 0.125)
          tree(x, y, size * (0.85 + rand() ** 2 * 1.22));
      }
      if (layer === 5) {
        const unit = Math.min(h, w * 0.5);
        tree(w * 0.034, h * 0.83, unit * 0.026);
        tree(w * 0.097, h * 0.85, unit * 0.015);
        tree(w * 0.988, h * 0.81, unit * 0.029);
        tree(w * 0.946, h * 0.84, unit * 0.018);
      }
      return path;
    });
    paint();
  }

  function paint() {
    const t = time / 30;
    const night = clamp((t - 0.54) * 3.1);
    const day = clamp((0.54 - t) * 2.2);
    const dusk = 1 - night - day;
    function shade(noon, sunset, midnight) {
      return rgb(sunset, day ? noon : midnight, day || night);
    }
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, shade([14, 48, 82], [12, 21, 39], [5, 9, 20]));
    gradient.addColorStop(
      0.32,
      shade([47, 110, 159], [40, 54, 82], [14, 24, 50]),
    );
    gradient.addColorStop(
      0.54,
      shade([112, 176, 209], [108, 87, 108], [31, 48, 80]),
    );
    gradient.addColorStop(
      0.69,
      shade([213, 228, 231], [239, 143, 106], [48, 73, 108]),
    );
    gradient.addColorStop(1, "#111319");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    const narrow = clamp((1.32 - w / h) * 1.7);
    const x = w * (mix(0.829, 0.88, narrow) + (t - 0.53) * 0.15);
    const y = h * (mix(0.542, 0.665, narrow) + (t - 0.53) * 0.75);
    function halo(cx, cy, r, inner, outer) {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, inner);
      g.addColorStop(1, outer);
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(Math.min(w / h, 1.65), 1);
    halo(0, 0, h * 0.39, "rgba(255,147,72," + dusk + ")", "rgba(255,123,61,0)");
    ctx.restore();
    ctx.fillStyle = "#fffbec";
    for (const [sx, sy, alpha, r] of stars) {
      ctx.globalAlpha = (1 - day) * alpha * clamp(1.3 - (sy / h) * 2 + night);
      const s = Math.max(1, Math.round(((0.5 + r ** 5 * 1.7) * h) / 760));
      ctx.fillRect(Math.floor(sx), Math.floor(sy), s, s);
    }
    ctx.globalAlpha = 1;
    function orb(cx, cy, light, base) {
      const s = Math.round(Math.min(w * 0.058, h * 0.062));
      halo(cx, cy, s * 3.9, light + "99", light + "00");
      halo(cx, cy, s * 1.4, light + "dd", light + "00");
      ctx.fillStyle = base;
      ctx.fillRect(Math.round(cx - s / 2), Math.round(cy - s / 2), s, s);
    }
    if (t < 0.78) orb(x, y, "#ffb341", "#fff6b4");
    if (t > 0.67)
      orb(
        w * (0.08 + 0.28 * (t - 0.67)),
        h * (0.78 - 1.55 * (t - 0.67)),
        "#7894d5",
        "#e6f2ff",
      );
    for (const cloud of clouds) {
      const warmth = clamp(
        1 - Math.hypot((cloud.x - x) / w, (cloud.y - y) / h) * 2,
      );
      const light = shade([204, 233, 252], [255, 163, 111], [89, 104, 138]);
      const body = shade([129, 172, 206], [96, 83, 106], [32, 42, 67]);
      ctx.globalAlpha = 0.18 + 0.52 * warmth;
      for (const [dx, dy, cw, ch] of cloud.tiles) {
        const left = cloud.x + dx + (t - 0.53) * w * 0.13;
        const top = cloud.y + dy;
        ctx.fillStyle = light;
        ctx.fillRect(left, top + ch * 0.65, cw, ch * 0.36 + 1);
        ctx.fillStyle = body;
        ctx.fillRect(left, top, cw - 1, ch * 0.8);
      }
    }
    ctx.globalAlpha = 1;
    const mist = [
      [90, 78, 104],
      [67, 62, 88],
      [46, 47, 69],
      [32, 34, 52],
      [21, 24, 37],
      [12, 14, 19],
    ];
    hills.forEach((path, i) => {
      const fade = 1 - i / 5;
      const base = shade(
        [33 + fade * 99, 45 + fade * 115, 57 + fade * 135],
        mist[i],
        [9 + fade * 17, 12 + fade * 25, 19 + fade * 43],
      );
      const ridge = ctx.createLinearGradient(0, 0, w, 0);
      ridge.addColorStop(0, base);
      ridge.addColorStop(0.48, base);
      ridge.addColorStop(
        0.82,
        shade(
          [33 + fade * 112, 45 + fade * 125, 57 + fade * 145],
          [
            [213, 123, 86],
            [177, 94, 69],
            [106, 63, 65],
            [61, 41, 53],
            [30, 27, 37],
            [12, 14, 19],
          ][i],
          [9 + fade * 17, 12 + fade * 25, 19 + fade * 43],
        ),
      );
      ridge.addColorStop(1, base);
      ctx.fillStyle = ridge;
      ctx.fill(path);
      if (i < 4 && dusk > 0.01) {
        ctx.save();
        ctx.clip(path);
        ctx.globalAlpha = dusk * (0.63 - i * 0.12);
        halo(x, y + h * 0.09, h * 0.33, "#ffb762", "#fda77300");
        ctx.restore();
      }
    });
  }

  new ResizeObserver(landscape).observe(canvas);
  landscape();
  return (seconds) => {
    time = seconds;
    if (w && h) paint();
  };
}
