import { createLandscape } from "./landscape.js?v=2";

const motion = matchMedia("(prefers-reduced-motion: reduce)");
const sky = document.querySelector(".sky");
const paint = createLandscape(sky);
let elapsed = 0,
  last,
  timer,
  visible = false;
function tick() {
  const now = performance.now();
  elapsed += now - last;
  last = now;
  paint((elapsed % 120000) / 120000);
  timer = setTimeout(tick, 1000 / 15);
}
function sync() {
  clearTimeout(timer);
  if (motion.matches) return paint(0);
  if (!visible || document.hidden || document.querySelector("dialog[open]"))
    return;
  last = performance.now();
  tick();
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  sync();
}).observe(sky);
document.addEventListener("visibilitychange", sync);
motion.addEventListener("change", sync);
for (const dialog of document.querySelectorAll("dialog"))
  new MutationObserver(sync).observe(dialog, {
    attributes: true,
    attributeFilter: ["open"],
  });

const reveal = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add("revealed");
      reveal.unobserve(target);
    }
  },
  { rootMargin: "0px 0px 0px 0px" },
);
for (const group of [
  ".tour-intro, .tour-frame",
  "#features article",
  ".storage-layout > div",
  ".journal-header, .entry",
  ".getting-started > div",
]) {
  document.querySelectorAll(group).forEach((node, i) => {
    node.style.setProperty("--delay", i * 70 + "ms");
    reveal.observe(node);
  });
}
