import { bakeCloud } from "./cloud-volume.js";
for (const [seed, direction] of [
  [193, 1],
  [972, -1],
  [538, 1],
]) {
  const pass = bakeCloud(seed, direction);
  postMessage(pass, [pass.dusk.buffer, pass.day.buffer, pass.night.buffer]);
}
close();
