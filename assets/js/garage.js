// Garage as a pit lane: on desktop the project cards slide sideways while you scroll down.
// A preview of the hovered project follows the cursor, and case-study cards grow into the case page (view transitions).
(function () {
  const g = document.getElementById("garage");
  if (!g) return;
  const DESK = matchMedia("(min-width:901px)").matches && !matchMedia("(max-height:520px)").matches;
  const FINE = matchMedia("(pointer: fine)").matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  /* ---------- the lane ---------- */
  let wrap, track, laneW = 0;
  if (DESK) {
    wrap = document.createElement("div"); wrap.className = "lane-wrap";
    const pin = document.createElement("div"); pin.className = "lane-pin";
    track = document.createElement("div"); track.className = "lane-track";
    [...g.querySelectorAll(".grp, .proj")].forEach((el) => track.appendChild(el)); // group labels act as dividers
    g.querySelectorAll(".work").forEach((w) => w.remove());
    pin.appendChild(track); wrap.appendChild(pin); g.appendChild(wrap);
    g.classList.add("lane");
    const size = () => { laneW = track.scrollWidth; wrap.style.height = Math.max(innerHeight, laneW - innerWidth + innerHeight) + "px"; update(); };
    addEventListener("resize", size); new ResizeObserver(size).observe(track); size();
    addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
  }
  let lastX = null;
  function update() {
    const r = wrap.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) return;
    const p = clamp(-r.top / Math.max(1, r.height - innerHeight)), x = -p * Math.max(0, laneW - innerWidth);
    if (x !== lastX) { lastX = x; track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`; }
  }

  /* ---------- floating preview that follows the cursor ---------- */
  const peek = document.getElementById("peek"), pimg = peek && peek.querySelector("img");
  if (peek && FINE && DESK) {
    let tx = 0, ty = 0, x = 0, y = 0, on = false, raf = 0;
    const loop = () => {
      const dx = tx - x; x += dx * 0.16; y += (ty - y) * 0.16;
      peek.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-115%) rotate(${clamp(dx * 0.06, -8, 8).toFixed(2)}deg) scale(${on ? 1 : 0.6})`;
      raf = on || Math.abs(dx) > 0.5 ? requestAnimationFrame(loop) : 0;
    };
    g.querySelectorAll(".proj").forEach((c) => {
      const src = c.querySelector(".shot img");
      c.addEventListener("pointerenter", (e) => { if (window.__lite) return; pimg.src = src.currentSrc || src.src; if (!on) { x = tx = e.clientX; y = ty = e.clientY; } on = true; peek.classList.add("on"); if (!raf) raf = requestAnimationFrame(loop); });
      c.addEventListener("pointermove", (e) => { tx = e.clientX; ty = e.clientY; });
      c.addEventListener("pointerleave", () => { on = false; peek.classList.remove("on"); });
    });
    addEventListener("scroll", () => { if (on) { on = false; peek.classList.remove("on"); } }, { passive: true });
  }

  /* ---------- case cards grow into the case page (cross-document view transitions) ---------- */
  const VT = "CSSViewTransitionRule" in window;
  window.PF = window.PF || {};
  PF.vt = VT;
  if (VT) {
    g.querySelectorAll('a.proj[href^="case/"]').forEach((a) => {
      a.dataset.vt = "1";
      a.addEventListener("click", () => { const im = a.querySelector(".shot img"); if (im) im.style.viewTransitionName = "case-shot"; if (peek) peek.classList.remove("on"); });
    });
    addEventListener("pageshow", () => g.querySelectorAll(".shot img").forEach((im) => (im.style.viewTransitionName = "")));
  }
})();
