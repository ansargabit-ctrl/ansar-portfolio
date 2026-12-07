// Polish pass: skid-mark cursor, tilt + spotlight cards, count-up numbers, masked text reveals,
// lap-complete moment with speed lines, waving chequered flag, and the hero headlight sweep.
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const FINE = matchMedia("(pointer: fine)").matches, DESK = matchMedia("(min-width:901px)").matches;
  const lite = () => !!window.__lite;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const night = () => document.documentElement.dataset.race === "night";
  const onScreen = (el, cb, opts) => { const io = new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting, e)), opts); io.observe(el); return io; };

  /* ---------- 2. skid marks behind the cursor ---------- */
  if (FINE && DESK) {
    const cv = document.createElement("canvas"); cv.id = "skid"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv);
    const x = cv.getContext("2d");
    const size = () => { cv.width = innerWidth; cv.height = innerHeight; }; size(); addEventListener("resize", size);
    const LIGHT = ["hero", "terminal", "garage", "finish"];
    let last = null, raf = 0, idle = 0;
    const tone = (px, py) => { // dark marks on light sections, light marks on dark ones
      const el = document.elementFromPoint(px, py), sec = el && el.closest("section");
      return sec && LIGHT.includes(sec.id) && !night() ? "13,15,18" : "220,240,238";
    };
    const fade = () => {
      x.globalCompositeOperation = "destination-out"; x.fillStyle = "rgba(0,0,0,.08)"; x.fillRect(0, 0, cv.width, cv.height);
      x.globalCompositeOperation = "source-over";
      raf = ++idle < 70 ? requestAnimationFrame(fade) : (x.clearRect(0, 0, cv.width, cv.height), 0);
    };
    addEventListener("pointermove", (e) => {
      if (lite() || document.documentElement.classList.contains("kbd")) return;
      const p = { x: e.clientX, y: e.clientY, t: performance.now() };
      if (last) {
        const dx = p.x - last.x, dy = p.y - last.y, d = Math.hypot(dx, dy), v = d / Math.max(1, p.t - last.t); // px per ms
        if (d > 1 && v > 0.35) {
          const nx = -dy / d, ny = dx / d, w = 5, a = clamp((v - 0.35) * 0.12, 0, 0.22);
          x.strokeStyle = `rgba(${tone(p.x, p.y)},${a.toFixed(3)})`; x.lineWidth = 3; x.lineCap = "round";
          [-1, 1].forEach((s) => { x.beginPath(); x.moveTo(last.x + nx * w * s, last.y + ny * w * s); x.lineTo(p.x + nx * w * s, p.y + ny * w * s); x.stroke(); });
          idle = 0; if (!raf) raf = requestAnimationFrame(fade);
        }
      }
      last = p;
    }, { passive: true });
    addEventListener("scroll", () => { last = null; }, { passive: true });
  }

  /* ---------- 3. tilt + spotlight + sweep on tiles and project cards ---------- */
  if (FINE) {
    $$(".tile, .proj").forEach((el) => {
      el.classList.add("spot");
      let raf = 0, ev = null;
      const paint = () => {
        raf = 0; if (!ev) return;
        const r = el.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height;
        el.style.setProperty("--mx", (px * 100).toFixed(1) + "%"); el.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        if (!lite()) el.style.transform = `perspective(900px) rotateX(${((0.5 - py) * 7).toFixed(2)}deg) rotateY(${((px - 0.5) * 9).toFixed(2)}deg) translateZ(0)`;
      };
      el.addEventListener("pointermove", (e) => { ev = e; if (!raf) raf = requestAnimationFrame(paint); });
      el.addEventListener("pointerenter", () => el.classList.add("lit"));
      el.addEventListener("pointerleave", () => { ev = null; el.classList.remove("lit"); el.style.transform = ""; });
    });
  }

  /* ---------- 4. numbers count up when they appear ---------- */
  function countUp(node, el) {
    const m = node.textContent.match(/^(\D*)(\d+)(.*)$/s); if (!m) return;
    const [, pre, num, post] = m, to = +num, t0 = performance.now(), dur = 1100 + Math.min(900, to * 2);
    const step = (now) => { const k = easeOut((now - t0) / dur); node.textContent = pre + Math.round(to * k) + post; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  const counted = new WeakSet();
  const targets = [...$$("#hero .stats > div").map((d) => [d, d.firstChild]), ...["#ghTotal", "#ghRepos", ".pw-hd + .bento .gh-n b"].map((s) => $(s)).filter(Boolean).map((e) => [e, e.firstChild])];
  targets.forEach(([el, node]) => node && onScreen(el, (vis) => {
    if (!vis || counted.has(el)) return;
    // wait for the logo intro to clear; github numbers may still be loading, so give them a moment
    const go = () => {
      if (!$("#lights").classList.contains("gone")) return setTimeout(go, 200);
      if (counted.has(el)) return; counted.add(el); countUp(el.firstChild, el);
    };
    setTimeout(go, el.closest("#pitwall") ? 450 : 300);
  }, { threshold: 0.6 }));

  /* ---------- 5. masked text reveals (same rhythm as the headings) ---------- */
  const lines = $$(".kick, #terminal .about p, .pw-hd p, #finish p, #season .head p, #journey .title p, .grp p, .tl-k, .tl-s").filter((el) => !el.closest("nav, #menu, #lights, .ch"));
  lines.forEach((el, i) => {
    el.classList.add("mask");
    // watch the parent: a fully clipped element never counts as "on screen" for the observer
    const io = onScreen(el.parentElement, (vis) => { if (vis) { el.style.transitionDelay = ((i % 4) * 60) + "ms"; el.classList.add("in"); io.disconnect(); } }, { threshold: 0.05 });
  });

  /* ---------- 6. lap complete + speed lines on the season track ---------- */
  const pin = $("#season .pin");
  if (pin) {
    const fx = document.createElement("canvas"); fx.className = "lapfx"; fx.setAttribute("aria-hidden", "true"); pin.appendChild(fx);
    const stamp = document.createElement("div"); stamp.className = "stamp"; stamp.setAttribute("aria-hidden", "true");
    stamp.innerHTML = '<b>LAP COMPLETE</b><span>P1 · SEASON 2026</span>'; pin.appendChild(stamp);
    const g = fx.getContext("2d");
    let W = 0, H = 0, visible = false, raf = 0, parts = [], lines = [], vel = 0, ly = scrollY, lt = performance.now(), done = false;
    const size = () => { W = fx.width = pin.clientWidth; H = fx.height = pin.clientHeight; };
    size(); addEventListener("resize", size);
    onScreen(pin, (v) => (visible = v));
    const COLORS = ["#00d7c3", "#ffffff", "#7af7e9", "#0a8f83"];
    function burst() {
      for (let i = 0; i < 160; i++) {
        const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 9;
        parts.push({ x: W / 2, y: H * 0.45, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4, w: 6 + Math.random() * 8, h: 3 + Math.random() * 4, c: COLORS[i % 4], life: 1 });
      }
      pin.classList.add("flash"); setTimeout(() => pin.classList.remove("flash"), 500);
      stamp.classList.add("on"); setTimeout(() => stamp.classList.remove("on"), 2600);
      window.PF && PF.sound && PF.sound.rev && PF.sound.rev();
      loop();
    }
    function loop() {
      raf = 0; g.clearRect(0, 0, W, H);
      // speed lines from the vanishing point when scrolling fast
      const sp = clamp(Math.abs(vel) / 4000);
      if (sp > 0.08 && !lite()) {
        for (let i = 0; i < 4; i++) if (Math.random() < sp) lines.push({ a: Math.random() * Math.PI * 2, d: 60 + Math.random() * 80, l: 0.2, life: 1 });
      }
      lines = lines.filter((s) => (s.life -= 0.06) > 0);
      lines.forEach((s) => { s.d += 38; const c = Math.cos(s.a), si = Math.sin(s.a), cx = W / 2, cy = H / 2;
        g.strokeStyle = `rgba(200,255,250,${(s.life * 0.35).toFixed(3)})`; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(cx + c * s.d, cy + si * s.d); g.lineTo(cx + c * (s.d + 90), cy + si * (s.d + 90)); g.stroke(); });
      parts = parts.filter((p) => (p.life -= 0.012) > 0);
      parts.forEach((p) => { p.vy += 0.25; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        g.save(); g.globalAlpha = Math.min(1, p.life * 1.5); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); });
      vel *= 0.9;
      if (parts.length || lines.length || Math.abs(vel) > 50) raf = requestAnimationFrame(loop); else g.clearRect(0, 0, W, H);
    }
    addEventListener("scroll", () => {
      if (!visible) return;
      const now = performance.now(), dt = Math.max(8, now - lt); vel = ((scrollY - ly) / dt) * 1000; ly = scrollY; lt = now;
      const k = window.__seasonK || 0;
      if (k > 0.985 && !done) { done = true; burst(); }
      if (k < 0.9) done = false;
      if (!raf && DESK) raf = requestAnimationFrame(loop);
    }, { passive: true });
  }

  /* ---------- 7. waving chequered flag ---------- */
  const flag = $("#finish .flag");
  if (flag) {
    const cv = document.createElement("canvas"); flag.appendChild(cv);
    const g = cv.getContext("2d"), CELL = 28, ROWS = 3;
    let raf = 0, visible = false;
    const size = () => { cv.width = flag.clientWidth; cv.height = flag.clientHeight; };
    size(); addEventListener("resize", size);
    const draw = (t) => {
      raf = 0; const W = cv.width, H = cv.height, cols = Math.ceil(W / CELL) + 1, top = (H - CELL * ROWS) / 2;
      g.clearRect(0, 0, W, H);
      const ink = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#0d0f12";
      const off = (c) => Math.sin(t / 380 - c * 0.42) * 7 + Math.sin(t / 900 - c * 0.13) * 3; // the wave travels along the flag
      for (let c = 0; c < cols; c++) {
        const x0 = c * CELL, x1 = x0 + CELL, o0 = off(c), o1 = off(c + 1), shade = (o1 - o0) / 14; // slope -> light/dark folds
        for (let r = 0; r < ROWS; r++) {
          const y0 = top + r * CELL;
          if ((c + r) % 2 === 0) { g.fillStyle = ink; g.globalAlpha = 0.92; }
          else { g.fillStyle = shade > 0 ? "#000" : "#fff"; g.globalAlpha = Math.abs(shade) * 0.25; }
          g.beginPath(); g.moveTo(x0, y0 + o0); g.lineTo(x1, y0 + o1); g.lineTo(x1, y0 + CELL + o1); g.lineTo(x0, y0 + CELL + o0); g.closePath(); g.fill();
        }
      }
      g.globalAlpha = 1;
      if (visible && !lite()) raf = requestAnimationFrame(draw);
    };
    onScreen(flag, (v) => { visible = v; if (v && !raf) raf = requestAnimationFrame(draw); });
    draw(0);
  }

  /* ---------- 8. headlight sweep across the hero ---------- */
  const hero = $("#hero");
  if (hero) {
    const beam = document.createElement("div"); beam.className = "beam"; beam.setAttribute("aria-hidden", "true"); hero.appendChild(beam);
    let heroVisible = true;
    onScreen(hero, (v) => (heroVisible = v));
    setInterval(() => {
      if (!heroVisible || document.hidden || lite() || !$("#lights").classList.contains("gone")) return;
      beam.classList.remove("go"); void beam.offsetWidth; beam.classList.add("go");
    }, 7500);
  }
})();
