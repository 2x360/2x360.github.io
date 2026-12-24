import { createLandscape } from "./landscape.js";
// The demo is a small, local time-of-day renderer. Terrain only changes on resize.
const home = document.querySelector("#home");
const canvas = home.querySelector(".sky");
const paint = createLandscape(canvas);
const range = home.querySelector(".ruler input");
const play = home.querySelector("#play");
const expand = home.querySelector("#expand");
const ruler = range.parentElement;
const stamp = (t) => "00:" + String(Math.floor(t)).padStart(2, "0");
let time = Number(range.value);
let playing = false,
  visible = true,
  request,
  start;

function seek(value) {
  time = value;
  for (const marker of ruler.querySelectorAll(".marker"))
    marker.classList.toggle(
      "current",
      Math.abs(time - Number(marker.dataset.time)) < 0.25,
    );
  range.value = time;
  ruler.style.setProperty("--pos", (time / 30) * 100 + "%");
  const label = stamp(time);
  home.querySelector(".time span").textContent = label;
  range.setAttribute("aria-valuetext", label + " of 00:30");
  paint(time);
}
function animate(now) {
  if (now - start >= 30000) {
    seek(30);
    toggle(false);
    return;
  }
  if (now - start - time * 1000 >= 1000 / 30) seek((now - start) / 1000);
  request = requestAnimationFrame(animate);
}
function schedule() {
  cancelAnimationFrame(request);
  if (
    !playing ||
    !visible ||
    document.hidden ||
    document.querySelector("dialog[open]")
  )
    return;
  start = performance.now() - time * 1000;
  request = requestAnimationFrame(animate);
}
function toggle(on) {
  playing = on;
  if (on && time >= 30) seek(0);
  play.title = on ? "Pause sky animation" : "Play sky animation";
  play.setAttribute("aria-label", play.title);
  play.classList.toggle("active", on);
  schedule();
}
function jump(t) {
  toggle(false);
  seek(t);
}
const keys = [0, 6, 11, 16, 21, 26, 30];
for (const t of keys.slice(1, -1)) {
  const mark = document.createElement("button");
  mark.className = "marker";
  mark.dataset.time = t;
  mark.title = "Jump to " + stamp(t);
  mark.setAttribute("aria-label", mark.title);
  mark.style.left = (t / 30) * 100 + "%";
  mark.onclick = () => jump(t);
  ruler.append(mark);
}
range.oninput = () => jump(Number(range.value));
play.onclick = () => toggle(!playing);
home.querySelector("#prev").onclick = () =>
  jump(keys.findLast((t) => t < time - 0.01) ?? 30);
home.querySelector("#next").onclick = () =>
  jump(keys.find((t) => t > time + 0.01) ?? 0);
function full(on) {
  home.classList.toggle("expanded", on);
  expand.title = on ? "Exit full screen" : "View sky in full screen";
  expand.setAttribute("aria-label", expand.title);
}
expand.onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  if (home.classList.contains("expanded")) return full(false);
  full(true);
  try {
    await home.requestFullscreen?.();
  } catch {
    /* CSS fallback */
  }
};
document.addEventListener("fullscreenchange", () =>
  full(document.fullscreenElement === home),
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !document.fullscreenElement) full(false);
});

new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  schedule();
}).observe(home);
document.addEventListener("visibilitychange", schedule);
for (const dialog of document.querySelectorAll("dialog"))
  new MutationObserver(schedule).observe(dialog, {
    attributes: true,
    attributeFilter: ["open"],
  });
seek(time);
