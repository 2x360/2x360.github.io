import { createLandscape } from "./landscape.js?v=8";

const motion = matchMedia("(prefers-reduced-motion: reduce)");
const sky = document.querySelector(".sky");
const paint = createLandscape(sky);
let elapsed = 0,
  last,
  frame,
  visible = false;
const cycle = 120000;
const phone = matchMedia("(max-width:800px)");
let painted = -Infinity;
function tick(now) {
  // Avoid jumping ahead after a slow frame or a resize.
  elapsed = (elapsed + Math.min(40, now - (last ?? now))) % cycle;
  last = now;
  if (!phone.matches || now - painted >= 1000 / 30 - 1) {
    paint(elapsed / cycle);
    painted = now;
  }
  frame = requestAnimationFrame(tick);
}
function sync() {
  cancelAnimationFrame(frame);
  if (motion.matches) return paint(0);
  if (!visible || document.hidden || document.querySelector("dialog[open]"))
    return;
  last = undefined;
  frame = requestAnimationFrame(tick);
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
  ".tour-intro h2, .lede, .tabs, .tour-frame",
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
