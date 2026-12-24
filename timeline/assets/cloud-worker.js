import { bakeCloud } from "./cloud-volume.js?v=2";

// Prioritize the first frame. Space subsequent bakes out on phones.
const banks = [
  [193, 1],
  [972, -1],
  [538, 1],
];
onmessage = async ({ data: { animate, compact } }) => {
  const poses = animate ? (compact ? 3 : 4) : 1;
  for (let pose = 0; pose < poses; pose++) {
    for (const [index, [seed, sign]] of banks.entries()) {
      if (pose)
        await new Promise((done) => setTimeout(done, compact ? 280 : 70));
      const pass = bakeCloud(seed, sign, (2 * Math.PI * pose) / poses);
      postMessage({ ...pass, index, pose, poses }, [
        pass.dusk.buffer,
        pass.day.buffer,
        pass.night.buffer,
      ]);
    }
  }
  close();
};
