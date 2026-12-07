// Kinetic hero name: letters widen and get heavier near the cursor (variable font "Anybody").
// Film grain: a small noise tile drawn once, laid over the page.
(function () {
  const FINE = matchMedia("(pointer: fine)").matches, MOBILE = matchMedia("(max-width:900px)").matches;

  /* ---------- hero letters ---------- */
  const h1 = document.querySelector("#hero h1"), hero = document.getElementById("hero");
  if (h1) {
    h1.classList.add("kin");
    const chars = [];
    h1.querySelectorAll(".ln > span").forEach((line) => {
      const txt = line.textContent; line.textContent = "";
      [...txt].forEach((c) => { const s = document.createElement("span"); s.className = "kc"; s.textContent = c; line.appendChild(s); chars.push(s); });
    });
    h1.setAttribute("aria-label", "Ansar Gabit");
    if (FINE) {
      let mx = -1e4, my = -1e4, raf = 0;
      const BASE_W = 64, BASE_G = 800;
      const paint = () => {
        raf = 0;
        chars.forEach((c) => {
          const r = c.getBoundingClientRect(), d = Math.hypot(mx - (r.left + r.width / 2), my - (r.top + r.height / 2));
          const f = Math.exp(-((d / 190) ** 2));
          c.style.fontVariationSettings = `"wdth" ${(BASE_W + 34 * f).toFixed(1)}, "wght" ${(BASE_G + 100 * f).toFixed(0)}`;
        });
      };
      hero.addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; if (!raf) raf = requestAnimationFrame(paint); });
      hero.addEventListener("pointerleave", () => { mx = my = -1e4; if (!raf) raf = requestAnimationFrame(paint); });
    }
  }

  /* ---------- film grain ---------- */
  if (!MOBILE) {
    const c = document.createElement("canvas"); c.width = c.height = 180;
    const x = c.getContext("2d"), img = x.createImageData(180, 180);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    x.putImageData(img, 0, 0);
    const g = document.createElement("div"); g.id = "grain"; g.setAttribute("aria-hidden", "true");
    g.style.backgroundImage = `url(${c.toDataURL()})`;
    document.body.appendChild(g);
  }
})();
