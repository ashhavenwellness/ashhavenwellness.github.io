// Day/night switch. Loaded in <head> so the page never flashes the wrong theme.
// The choice is remembered on this device only; nothing is ever sent anywhere.
(() => {
  "use strict";
  const root = document.documentElement;
  const saved = () => { try { return localStorage.getItem("theme"); } catch { return null; } };
  const save = (v) => { try { localStorage.setItem("theme", v); } catch { /* private mode: the choice lasts for this page */ } };
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const dusk = matchMedia("(prefers-color-scheme: dark)");
  const usual = root.dataset.default; // "auto" follows the device; "day" or "night" pins the first visit
  const pick = () => { root.dataset.theme = (saved() || (usual === "day" || usual === "night" ? usual : dusk.matches ? "night" : "day")) === "night" ? "night" : "day"; };
  pick();

  function sync() {
    const night = root.dataset.theme === "night";
    for (const b of document.querySelectorAll("[data-theme-toggle]")) b.setAttribute("aria-checked", String(night));
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", night ? "#141c12" : "#fffbf4");
  }

  function shift(night, from) {
    const apply = () => { root.dataset.theme = night ? "night" : "day"; sync(); };
    save(night ? "night" : "day");
    if (!document.startViewTransition || still.matches) return apply();
    const r = from.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add("is-shifting");
    const change = document.startViewTransition(apply);
    change.ready.then(() => root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
      { duration: 750, easing: "cubic-bezier(.3, .6, .2, 1)", pseudoElement: "::view-transition-new(root)" },
    )).catch(() => {});
    change.finished.finally(() => root.classList.remove("is-shifting"));
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-theme-toggle]");
    if (t) shift(root.dataset.theme !== "night", t);
  });
  dusk.addEventListener("change", () => { if (!saved()) { pick(); sync(); } });
  document.addEventListener("DOMContentLoaded", sync);
})();
