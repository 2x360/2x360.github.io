// Build small 3D cumulus volumes once, outside the animation loop.
// March through each one from the sun and from the viewer, retaining
// three lighting passes so the sky can change without re-baking the noise.
const width = 288,
  height = 96,
  depth = 44;
const slice = width * height;
const clamp = (x) => Math.min(1, Math.max(0, x));

function noiseField(random) {
  const n = 64,
    plane = n * n;
  const values = Float32Array.from({ length: n * plane }, () => random() - 0.5);
  return (x, y, z) => {
    const ix = Math.floor(x),
      iy = Math.floor(y),
      iz = Math.floor(z);
    const fx = x - ix,
      fy = y - iy,
      fz = z - iz;
    const a = fx * fx * (3 - 2 * fx),
      b = fy * fy * (3 - 2 * fy),
      c = fz * fz * (3 - 2 * fz);
    const left = ix & 63,
      right = (ix + 1) & 63;
    const row = (iy & 63) * n,
      next = ((iy + 1) & 63) * n;
    const near = (iz & 63) * plane,
      far = ((iz + 1) & 63) * plane;
    const sample = (k) => values[k + left] * (1 - a) + values[k + right] * a;
    return (
      (sample(near + row) * (1 - b) + sample(near + next) * b) * (1 - c) +
      (sample(far + row) * (1 - b) + sample(far + next) * b) * c
    );
  };
}

export function bakeCloud(seed, direction, phase = 0) {
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const noise = noiseField(random);
  const density = new Float32Array(slice * depth);
  // Overlap lobes of different radii above a shared condensation level.
  function lobe(cx, cy, cz, rx, ry, rz) {
    for (let k = 0; k < depth; k++) {
      const dz = ((k - cz) / rz) ** 2;
      if (dz > 1) continue;
      for (
        let j = Math.max(0, Math.floor(cy - ry));
        j < Math.min(height, cy + ry);
        j++
      ) {
        const dy = dz + ((j - cy) / ry) ** 2;
        if (dy > 1) continue;
        for (
          let i = Math.max(0, Math.floor(cx - rx));
          i < Math.min(width, cx + rx);
          i++
        ) {
          const f = 1 - dy - ((i - cx) / rx) ** 2;
          const p = k * slice + j * width + i;
          density[p] = Math.max(density[p], f);
        }
      }
    }
  }
  const peak = 110 + random() * 68;
  for (let i = 0; i < 24; i++) {
    const x = 27 + 10 * i;
    const mass = Math.exp(-(((x - peak) / 70) ** 2));
    const size =
      (4 + mass * (8 + random() * 35) + random() * 8) *
      (1 + 0.16 * (Math.sin(phase + i * 0.6) - Math.sin(i * 0.6)));
    lobe(
      x,
      69 - size * 0.48 + random() * 9,
      18 + random() * 8,
      Math.min(12 + size * 0.77, x - 1, width - x - 1),
      size * 0.82,
      8 + mass * 10,
    );
  }
  for (let i = 0; i < 40; i++) {
    const x = 16 + random() * 256;
    lobe(
      x,
      55 + random() * 21,
      10 + random() * 22,
      8 + random() * 8,
      3 + random() * 7,
      3 + random() * 5,
    );
  }
  // Vary shear with altitude. Fine turbulent detail travels through
  // the formation while its larger billows rise and settle independently.
  const shift = 9 * Math.sin(phase),
    rise = 6 * (Math.cos(phase) - 1);
  for (let j = 0; j < depth; j++)
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const p = j * slice + y * width + x;
        if (!density[p]) continue;
        const windX = x + shift * (86 - y) * 0.021;
        const windY = y + rise * 0.55;
        let v = 0;
        for (let f = 0.035, amp = 1.22; f < 0.82; f *= 2.13, amp *= 0.61)
          v += amp * noise(windX * f, windY * f, (j * 2.4 + rise) * f);
        const envelope = density[p];
        density[p] =
          clamp((envelope + v - 0.72) * 3.1) *
          clamp(envelope * 3) *
          clamp((81 - y + v * 15) * 0.21);
      }

  const dusk = new Uint8ClampedArray(slice * 4);
  const day = new Uint8ClampedArray(slice * 4);
  const night = new Uint8ClampedArray(slice * 4);
  const sunset = new Float32Array(slice);
  const overhead = new Float32Array(slice);
  const opacity = new Float32Array(slice);
  // Propagate optical depth along angled light paths. Integrate scattered
  // light back-to-front using the same absorption for the three palettes.
  for (let z = depth - 1; z >= 0; z--) {
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const p = y * width + x;
        const incoming =
          y + 1 < height && x > 1 && x < width - 2
            ? sunset[p + width + direction * 2]
            : 0;
        const d = density[z * slice + p];
        sunset[p] = incoming + d;
      }
    for (let y = height - 1; y >= 0; y--)
      for (let x = 0; x < width; x++) {
        const p = y * width + x;
        const d = density[z * slice + p];
        overhead[p] = (y > 1 ? overhead[p - 2 * width] : 0) + d;
        if (!d) continue;
        const sun = Math.exp(-sunset[p] * 0.31),
          sky = Math.exp(-overhead[p] * 0.18);
        const a = 1 - Math.exp(-d * 0.21);
        const next = opacity[p] * (1 - a) + a;
        const k = a / next;
        opacity[p] = next;
        const q = p * 4;
        function scatter(pass, r, g, b) {
          pass[q] += (r - pass[q]) * k;
          pass[q + 1] += (g - pass[q + 1]) * k;
          pass[q + 2] += (b - pass[q + 2]) * k;
          pass[q + 3] = 255 * next;
        }
        scatter(
          dusk,
          54 + sky * 32 + sun * 265,
          53 + sky * 34 + sun * 126,
          76 + sky * 39 + sun * 42,
        );
        scatter(day, 110 + sky * 150, 139 + sky * 121, 175 + sky * 85);
        scatter(night, 16 + sky * 39, 25 + sky * 46, 49 + sky * 62);
      }
  }
  return { width, height, dusk, day, night };
}
