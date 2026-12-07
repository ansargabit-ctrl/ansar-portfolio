// Telemetry HUD: scroll speed as km/h, section as gear, an RPM bar, DRS when you scroll fast.
// The same speed stretches the pit-lane screenshots a little. Runs only while the page is moving.
(function () {
  const hud = document.getElementById("hud");
  if (!hud || !matchMedia("(min-width:901px) and (pointer: fine)").matches) return;
  const spd = document.getElementById("hSpd"), gear = document.getElementById("hGear"), drs = document.getElementById("hDrs");
  const leds = [...document.querySelectorAll("#hRpm i")], garage = document.getElementById("garage");
  const SECTIONS = ["hero", "season", "journey", "pitwall", "terminal", "garage", "final", "finish"].map((id) => document.getElementById(id)).filter(Boolean);
  let y = scrollY, t = performance.now(), v = 0, raf = 0, lastLit = -1, lastGear = "", lastSkew = 0, hideT = 0;

  function gearAt() {
    const mid = scrollY + innerHeight * 0.45;
    let g = 0;
    SECTIONS.forEach((s, i) => { let top = 0; for (let e = s; e; e = e.offsetParent) top += e.offsetTop; if (mid >= top) g = i; });
    return g === 0 ? "N" : String(g);
  }
  function frame(now) {
    raf = 0;
    const dt = Math.max(8, now - t), dy = scrollY - y; t = now; y = scrollY;
    v += ((dy / dt) * 1000 - v) * 0.25;          // px per second, smoothed
    if (Math.abs(dy) < 0.5) v *= 0.86;             // coasting when the wheel stops
    const kmh = Math.min(360, Math.abs(v) * 0.11);
    spd.textContent = String(Math.round(kmh)).padStart(3, "0");
    const lit = Math.round((kmh / 360) * leds.length);
    if (lit !== lastLit) { lastLit = lit; leds.forEach((l, i) => (l.className = i < lit ? (i < 6 ? "g" : i < 10 ? "y" : "r") : "")); }
    drs.classList.toggle("on", kmh > 220);
    const g = gearAt(); if (g !== lastGear) { lastGear = g; gear.textContent = g; }
    clearTimeout(hideT);
    hud.classList.toggle("on", scrollY > innerHeight * 0.6 && g !== String(SECTIONS.length - 1) && document.getElementById("lights").classList.contains("gone") &&!document.getElementById("nav").classList.contains("open"));
    // speed stretch on the pit lane
    const skew = Math.max(-7, Math.min(7, -v * 0.0028));
    if (garage && Math.abs(skew - lastSkew) > 0.05) { lastSkew = skew; garage.style.setProperty("--skew", skew.toFixed(2) + "deg"); }
    if (Math.abs(v) > 2 || Math.abs(lastSkew) > 0.05) raf = requestAnimationFrame(frame);
    else { spd.textContent = "000"; leds.forEach((l) => (l.className = "")); lastLit = 0; drs.classList.remove("on"); garage && garage.style.setProperty("--skew", "0deg"); lastSkew = 0; hideT = setTimeout(() => hud.classList.remove("on"), 1400); }
  }
  addEventListener("scroll", () => { if (!raf) { t = performance.now(); raf = requestAnimationFrame(frame); } }, { passive: true });
})();
