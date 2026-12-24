import { drawClouds, onCloudsReady } from "./clouds.js?v=2";
// Paint a fixed lunar surface once. Coordinates are in lunar radii.
function lunarSurface() {
  const disc = document.createElement("canvas");
  disc.width = disc.height = 192;
  const g = disc.getContext("2d");
  g.setTransform(96, 0, 0, 96, 96, 96);
  g.beginPath();
  g.arc(0, 0, 1, 0, Math.PI * 2);
  g.clip();
  const light = g.createRadialGradient(-0.27, -0.32, 0, 0, 0, 1);
  light.addColorStop(0, "#fffef5");
  light.addColorStop(0.7, "#edf3ff");
  light.addColorStop(0.94, "#d1def5");
  light.addColorStop(1, "#afc5eb");
  g.fillStyle = light;
  g.fillRect(-1, -1, 2, 2);

  // Overlapping patches form the darker lunar plains.
  for (const [x, y, r] of [
    [-0.52, -0.24, 0.48],
    [-0.28, -0.47, 0.35],
    [-0.67, 0.18, 0.29],
    [0.17, -0.34, 0.24],
    [0.45, -0.16, 0.33],
    [0.68, 0.12, 0.2],
    [-0.18, 0.31, 0.24],
  ]) {
    const sea = g.createRadialGradient(x, y, 0, x, y, r);
    sea.addColorStop(0, "#52668d48");
    sea.addColorStop(0.63, "#50648733");
    sea.addColorStop(1, "#53678c00");
    g.fillStyle = sea;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  g.globalAlpha = 0.36;
  // Recessed craters have a shaded upper wall and a sunlit lower rim.
  for (const [x, y, r] of [
    [-0.48, -0.28, 0.19],
    [-0.26, -0.57, 0.085],
    [-0.68, 0.1, 0.11],
    [0.34, -0.21, 0.14],
    [0.54, -0.04, 0.068],
    [0.14, -0.5, 0.086],
    [0.71, -0.39, 0.065],
    [-0.18, 0.53, 0.13],
    [-0.38, 0.38, 0.059],
    [0.39, 0.48, 0.085],
    [0.21, 0.63, 0.046],
    [-0.13, -0.07, 0.07],
  ]) {
    const pit = g.createLinearGradient(
      x - r * 0.45,
      y - r,
      x + r * 0.45,
      y + r,
    );
    pit.addColorStop(0, "#54699091");
    pit.addColorStop(0.47, "#7586a75e");
    pit.addColorStop(0.76, "#9caece30");
    pit.addColorStop(1, "#ffffffeb");
    g.fillStyle = pit;
    g.beginPath();
    g.ellipse(
      x,
      y,
      r * (1 - 0.4 * Math.hypot(x, y)),
      r,
      Math.atan2(y, x),
      0,
      Math.PI * 2,
    );
    g.fill();
  }
  return disc;
}

// Canvas renderer shared by the animated hero and the empty watch page.
export function createLandscape(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const rgb = (a, b, t) =>
    "rgb(" + a.map((v, i) => Math.round(mix(v, b[i], t))).join(",") + ")";

  let w, h, stars, hills, compact;
  let time = 0;
  const moon = lunarSurface();
  const sun = { x: 0, y: 0, radius: 0, rays: new Float32Array(16) };
  // One feathered shaft, shared by all the moving rays.
  const beam = document.createElement("canvas");
  beam.width = 128;
  beam.height = 384;
  const b = beam.getContext("2d");
  const fade = b.createLinearGradient(0, 0, 0, beam.height);
  fade.addColorStop(0, "#fff7c000");
  fade.addColorStop(0.17, "#ffebacde");
  fade.addColorStop(0.4, "#ffd595ab");
  fade.addColorStop(0.78, "#ffb4722e");
  fade.addColorStop(1, "#ffae6500");
  b.fillStyle = fade;
  b.filter = "blur(10px)";
  b.beginPath();
  b.moveTo(59, 0);
  b.lineTo(69, 0);
  b.lineTo(104, 384);
  b.lineTo(24, 384);
  b.fill();

  function sunlight(x, y, angle, strength) {
    if (strength <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = "screen";
    const drift = 0.085 * Math.sin(6 * angle);
    const rays = sun.rays;
    const visibility = rays.reduce((a, b) => a + b, 0) / rays.length;
    // Forward scattering brightens the gaps as a cloud edge crosses the sun.
    const edge = 1 + 1.65 * (1 - visibility);
    for (let i = 0; i < 16; i++) {
      const phase = i * 2.39996;
      const sway = Math.sin((7 + (i % 4)) * angle + phase);
      const pulse = 0.5 + 0.5 * Math.cos((9 + (i % 5)) * angle + phase);
      const width =
        h * (0.035 + 0.028 * (1 + Math.cos(phase))) * (0.8 + 0.4 * pulse);
      const length = h * (0.52 + 0.1 * Math.sin(phase) + 0.05 * sway);
      ctx.save();
      ctx.rotate(-0.57 + i * 0.103 + drift + 0.045 * sway);
      const direct =
        (rays[Math.max(i - 1, 0)] + rays[i] * 2 + rays[Math.min(15, i + 1)]) *
        0.25;
      ctx.globalAlpha =
        strength * (0.05 + 0.24 * pulse * pulse) * direct ** 2.2 * edge;
      ctx.drawImage(beam, -width / 2, 0, width, length);
      ctx.restore();
    }
    ctx.restore();
  }

  function landscape() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    compact = clamp((960 - box.width) / 210);
    const scale = Math.min(
      devicePixelRatio,
      box.width < 800 ? 1.5 : 2,
      2048 / box.width,
      1200 / box.height,
    );
    w = canvas.width = Math.round(box.width * scale);
    h = canvas.height = Math.round(box.height * scale);
    // A fixed seed keeps each tree, cloud and star in place through the cycle.
    let seed = 18387;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    stars = Array.from({ length: Math.round((w * h) / 9800) }, () => [
      rand() * w,
      rand() * 0.59 * h,
      rand(),
      rand(),
    ]);
    // Cache the expensive block geometry and atmospheric scattering at resize.
    // The sky loop only composites the finished lighting passes.
    const profiles = [
      [
        0.32, 0.29, 0.46, 0.53, 0.57, 0.6, 0.63, 0.62, 0.6, 0.575, 0.578, 0.55,
        0.5,
      ],
      [
        0.36, 0.36, 0.48, 0.51, 0.58, 0.615, 0.66, 0.67, 0.63, 0.61, 0.62, 0.57,
        0.52,
      ],
      [
        0.45, 0.49, 0.5, 0.57, 0.59, 0.66, 0.68, 0.71, 0.68, 0.65, 0.6, 0.58,
        0.56,
      ],
      [
        0.52, 0.54, 0.63, 0.67, 0.69, 0.7, 0.75, 0.75, 0.7, 0.66, 0.68, 0.63,
        0.6,
      ],
      [
        0.59, 0.63, 0.655, 0.69, 0.74, 0.78, 0.82, 0.8, 0.745, 0.7, 0.69, 0.685,
        0.64,
      ],
      [
        0.67, 0.73, 0.73, 0.79, 0.82, 0.84, 0.87, 0.89, 0.81, 0.79, 0.74, 0.73,
        0.7,
      ],
      [
        0.71, 0.78, 0.81, 0.86, 0.91, 0.95, 0.99, 0.97, 0.93, 0.83, 0.81, 0.75,
        0.69,
      ],
    ];
    const forestSeed = seed;
    function terrain(night) {
      seed = forestSeed;
      const buffer = document.createElement("canvas");
      buffer.width = w;
      buffer.height = h;
      const g = buffer.getContext("2d");
      const unit = Math.min(h, w * 0.59);
      const narrow = clamp((1.32 - w / h) * 1.7);
      const brightX = mix(0.819, 0.875, narrow);
      const block = (x, y, a, b, color) => {
        g.fillStyle = color;
        g.fillRect(Math.round(x), Math.round(y), Math.ceil(a), Math.ceil(b));
      };
      profiles.forEach((profile, i) => {
        const size = Math.max(1, Math.round(unit * (0.002 + i * 0.00073)));
        const base = (
          night
            ? [
                "#303f61",
                "#243451",
                "#1c2943",
                "#14223a",
                "#101b2c",
                "#0b1422",
                "#070e18",
              ]
            : [
                "#905e61",
                "#644858",
                "#3b374c",
                "#26293d",
                "#1b2131",
                "#131a26",
                "#0a1018",
              ]
        )[i];
        const edge = night ? "#92baf4" : "#ffad60";
        function pine(x, y, s) {
          const height = s * (14 + rand() * 5);
          const top = y - height;
          block(x - s * 0.46, top, s, height + s, base);
          const side = x < brightX * w ? 1 : -1;
          for (let j = 0; j < 5; j++) {
            const a = s * (0.78 + j * 0.54 + rand() * 0.5);
            const b = top + j * height * 0.17;
            block(x - a * 0.54, b, a * 1.08, s * 1.8, base);
            block(x - a, b + s, a * 2, s * 1.75, base);
            block(x - a * 0.45, b + s * 2.5, a * 0.9, s, base);
            if (s < 1.8) continue;
            for (let k = 0; k < 10; k++) {
              const dx = a * (rand() * 2 - 1);
              const dy = rand() * 2.1;
              block(
                x + dx,
                b + s * (0.83 + dy),
                s * 0.58,
                s * 0.51,
                rand() > 0.45 ? "#0003" : "#9dc8ca12",
              );
            }
            g.globalAlpha = (0.045 + rand() * 0.28) * (night ? 0.35 : 1);
            block(x + (side > 0 ? a - s * 0.08 : -a), b + s, s * 0.09, s, edge);
            block(x + (side > 0 ? 0 : -a * 0.54), b, a * 0.54, s * 0.06, edge);
            g.globalAlpha = 1;
          }
        }
        const ground = [];
        for (let x = 0; x < w + size; x += size) {
          const u = Math.min(11.999, (x / w) * 12),
            k = Math.floor(u);
          const f = u - k;
          const ridge = mix(
            profile[k],
            profile[k + 1],
            mix(f, f * f * (3 - 2 * f), 0.54),
          );
          const rough =
            0.008 * Math.sin(6 * u + i) +
            0.004 * Math.sin(17 * u + 7 * i) +
            0.003 * Math.sin(34 * u) +
            rand() * 0.006;
          const y =
            Math.round(
              ((ridge + rough + narrow * (1 - ridge) * 0.4) * h) / size,
            ) * size;
          ground.push(y);
          block(x, y, size, h - y, base);
          block(
            x,
            y,
            size,
            unit * (0.038 + rand() * 0.09),
            rand() > 0.6 ? "#ffffff02" : "#00000005",
          );
          // Snow and copper-lit cliff edges along the high western face.
          if (!narrow && i === 0 && y < h * 0.414) {
            block(
              x,
              y,
              size,
              (0.418 - y / h) * h * (0.12 + rand() * 0.105),
              "#8e94ab",
            );
            block(x, y, size, size * 1.5, night ? "#afc4e6" : "#ffb391");
          }
          if (x < w * 0.322 && i < 4 && rand() < 0.12) {
            g.globalAlpha = rand() * 0.15;
            block(x, y, size, unit * rand() * 0.056, edge);
            g.globalAlpha = 1;
          }
        }
        for (let x = 0; x < w; x += size * (0.42 + rand() * 1.15)) {
          const y = ground[Math.floor(x / size)];
          if (y < h * 0.43 || rand() > 0.78) continue;
          pine(x, y, size * (0.13 + rand() ** 2 * (0.25 + 0.075 * i)));
        }
        if (i === 6)
          for (const [pos, s] of [
            [0.001, 0.041],
            [0.055, 0.019],
            [0.096, 0.012],
            [0.137, 0.009],
            [0.954, 0.019],
            [0.995, 0.044],
          ]) {
            pine(w * pos, ground[Math.floor((pos * w) / size)], unit * s);
          }
        // Mist builds up below the crest. Each nearer ridge occludes the last.
        if (i < 6) {
          const fog = document.createElement("canvas");
          fog.width = Math.ceil(w / 6);
          fog.height = Math.ceil(h / 6);
          const f = fog.getContext("2d");
          const tint = night
            ? "124,162,216"
            : i < 2
              ? "255,176,146"
              : "184,163,186";
          const band = f.createLinearGradient(
            0,
            (-h * 0.03) / 6,
            0,
            (h * 0.18) / 6,
          );
          for (const [p, a] of [
            [0, 0],
            [0.17, 0.03],
            [0.47, 0.55],
            [0.8, 0.22],
            [1, 0],
          ])
            band.addColorStop(p, "rgba(" + tint + "," + a + ")");
          for (let col = 0; col < fog.width; col++) {
            const u = (col * 6) / w;
            const level =
              ground[Math.floor((col * 6) / size)] +
              h * (0.011 * Math.sin(u * 24 + i) + 0.006 * Math.sin(u * 65));
            f.setTransform(1, 0, 0, 1, col, level / 6);
            f.globalAlpha = 0.74 + 0.21 * Math.cos(31 * u + i);
            f.fillStyle = band;
            f.fillRect(0, (-h * 0.03) / 6, 1, (h * 0.21) / 6);
          }
          g.save();
          g.filter = "blur(" + Math.max(1, unit * 0.011) + "px)";
          g.globalAlpha = (night ? 0.38 : 0.83) * (1 - i * 0.065);
          g.drawImage(fog, 0, 0, w, h);
          g.restore();
        }
      });
      // Keep the scattering inside the landscape silhouette.
      g.globalCompositeOperation = "source-atop";
      const sx = brightX * w,
        sy = h * mix(0.51, 0.66, narrow);
      if (!night) {
        const glow = g.createRadialGradient(sx, sy, 0, sx, sy, h * 0.46);
        glow.addColorStop(0, "#ffad40ee");
        glow.addColorStop(0.24, "#ff883c99");
        glow.addColorStop(0.58, "#fa855337");
        glow.addColorStop(1, "#ff816000");
        g.fillStyle = glow;
        g.fillRect(0, 0, w, h);
      }
      return buffer;
    }
    hills = [terrain(false), terrain(true)];
    paint();
  }
  function paint() {
    const angle = time * Math.PI * 2;
    const arc = Math.sin(angle);
    const elevation = arc * (0.08 + 0.92 * arc * arc);
    const night = clamp(elevation * 1.55);
    const day = clamp(-elevation * 1.14);
    const dusk = 1 - night - day;
    function shade(noon, sunset, midnight) {
      return rgb(sunset, day ? noon : midnight, day || night);
    }
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, shade([14, 48, 82], [21, 33, 55], [5, 9, 20]));
    gradient.addColorStop(
      0.32,
      shade([47, 110, 159], [40, 54, 82], [14, 24, 50]),
    );
    gradient.addColorStop(
      0.54,
      shade([112, 176, 209], [105, 85, 102], [31, 48, 80]),
    );
    gradient.addColorStop(
      0.64,
      shade([213, 228, 231], [239, 125, 81], [48, 73, 108]),
    );
    gradient.addColorStop(1, "#111319");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    const narrow = clamp((1.32 - w / h) * 1.7);
    // On portrait screens, let the rising sun travel to the edge of the
    // valley before it crosses the height of the buttons.
    const rise = clamp(-elevation);
    const x =
      w *
      mix(
        0.819 + elevation * 0.05 + compact * (0.048 + rise * 0.076),
        0.86 + rise * 0.44,
        narrow,
      );
    const y =
      h *
      mix(
        0.503 + elevation * 0.34,
        0.665 + elevation * (elevation > 0 ? 0.34 : 0.12 + rise * 0.18),
        narrow,
      );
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
    halo(
      0,
      0,
      h * 0.326,
      "rgba(255,128,46," + dusk + ")",
      "rgba(255,123,61,0)",
    );
    ctx.restore();
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(3.8, 1);
    halo(0, 0, h * 0.138, "rgba(255,169,60," + dusk + ")", "#ff714000");
    ctx.restore();
    ctx.fillStyle = "#fffbec";
    for (const [sx, sy, alpha, r] of stars) {
      // Stable phases and whole cycles keep the twinkle seamless at the loop.
      const twinkle =
        night *
        (0.16 * Math.sin(angle * (16 + Math.floor(r * 18)) + sx) +
          0.07 * Math.sin(angle * 41 + sy));
      ctx.globalAlpha =
        clamp(alpha * (1 + twinkle)) *
        (1 - day) *
        clamp(1.3 - (sy / h) * 2 + night);
      const s = Math.max(1, Math.round(((0.5 + r ** 5 * 1.7) * h) / 760));
      ctx.fillRect(Math.floor(sx), Math.floor(sy), s, s);
      if (night > 0 && alpha > 0.78 && r > 0.55) {
        ctx.globalAlpha *= night * (0.25 + twinkle);
        halo(sx + s / 2, sy + s / 2, s * 3.5, "#c5defec0", "#97c2ff00");
        ctx.fillStyle = "#fffbec";
      }
    }
    ctx.globalAlpha = 1;
    // Two falloff distances blend a close bloom into a wider atmospheric glow.
    function glow(cx, cy, radius, color, intensity) {
      const reach = radius * 8;
      const bloom = ctx.createRadialGradient(cx, cy, 0, cx, cy, reach);
      for (let i = 0; i <= 32; i++) {
        const d = Math.max(0, i / 4 - 1);
        const strength =
          0.58 * Math.exp(-d * 2.3) + 0.42 * Math.exp((-d * d) / 6);
        bloom.addColorStop(
          i / 32,
          "rgba(" + color + "," + intensity * strength + ")",
        );
      }
      ctx.fillStyle = bloom;
      ctx.fillRect(cx - reach, cy - reach, 2 * reach, 2 * reach);
    }
    if (elevation < 0.4) {
      // The solar limb sits a quarter of the way into the gradient.
      // Keep its center fractional so slow movement never snaps to a pixel.
      const radius = Math.min(w * 0.045, h * 0.042);
      const reach = radius * 4;
      const sun = ctx.createRadialGradient(x, y, 0, x, y, reach);
      sun.addColorStop(0, "#fffff9");
      sun.addColorStop(0.17, "#fffef1");
      sun.addColorStop(0.22, "#fffbdc");
      sun.addColorStop(0.242, "#fff3baf5");
      sun.addColorStop(0.26, "#ffe693b0");
      sun.addColorStop(0.295, "#ffdb7670");
      sun.addColorStop(0.43, "#ffc14b36");
      sun.addColorStop(0.68, "#ffa63c10");
      sun.addColorStop(1, "#ff983600");
      ctx.globalAlpha = clamp(1 - elevation * 2.5);
      glow(x, y, radius, "255,183,59", 0.58);
      ctx.fillStyle = sun;
      ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
      ctx.globalAlpha = 1;
    }
    if (night > 0.75) {
      // Two brief streaks during the darkest part of each loop.
      for (const [start, origin] of [
        [0.194, 0.69],
        [0.309, 0.41],
      ]) {
        const t = (time - start) / 0.012;
        if (t <= 0 || t >= 1) continue;
        const x = w * (origin - 0.17 * t),
          y = h * (0.085 + 0.157 * t);
        const tail = ctx.createLinearGradient(
          x,
          y,
          x + w * 0.09,
          y - h * 0.084,
        );
        tail.addColorStop(0, "#fffbe9");
        tail.addColorStop(1, "#a9dfff00");
        ctx.save();
        ctx.globalAlpha = 0.78 * Math.sin(Math.PI * t) ** 2;
        ctx.strokeStyle = tail;
        ctx.lineWidth = Math.max(1, h / 640);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w * 0.09, y - h * 0.084);
        ctx.stroke();
        halo(x, y, h * 0.011, "#dfedffab", "#a2c1ff00");
        ctx.restore();
      }
    }
    if (night > 0) {
      const mx =
        w * (0.205 + 0.064 * Math.cos(angle) - compact * (1 - narrow) * 0.056);
      const my =
        h * mix(0.62 - 0.4 * elevation, 0.19 - 0.015 * elevation, narrow);
      const radius = Math.min(w * 0.046, h * 0.042);
      ctx.save();
      ctx.globalAlpha = night;
      glow(mx, my, radius, "159,195,255", 0.44);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(moon, mx - radius, my - radius, 2 * radius, 2 * radius);
      ctx.restore();
    }
    sun.x = x;
    sun.y = y;
    sun.radius = Math.min(w * 0.045, h * 0.042);
    sun.rays.fill(1);
    drawClouds(ctx, w, h, angle, day, night, false, dusk > 0 ? sun : null);
    ctx.drawImage(hills[0], 0, 0);
    const cool = night + day * 0.86;
    if (cool > 0) {
      ctx.globalAlpha = cool;
      ctx.drawImage(hills[1], 0, 0);
      ctx.globalAlpha = 1;
    }
    // Let shafts pass through the fog and fade as the sun drops behind the ridge.
    sunlight(x, y, angle, dusk * clamp(1 - elevation * 3.6));
  }

  onCloudsReady(() => {
    if (hills) paint();
  });
  let resizeFrame;
  new ResizeObserver(() => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(landscape);
  }).observe(canvas);
  return (phase) => {
    time = phase;
    if (w && h) paint();
  };
}
