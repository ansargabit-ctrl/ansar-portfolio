// Shared effects: heading decode, magnetic buttons, lap-timer progress, sound, pixel page transitions, konami code.
// Works on the home page and on the case pages.
(function () {
  const PF = (window.PF = window.PF || {});
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const FINE = matchMedia("(pointer: fine)").matches;
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

  /* ---------- sound: synthesized, off until the visitor turns it on ---------- */
  const sound = (PF.sound = (function () {
    let ctx = null, on = store.get("pf-sound") === "1";
    const ensure = () => { if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); } if (ctx.state === "suspended") ctx.resume(); return ctx; };
    const env = (g, t, a, d, peak) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
    const blip = (f, dur, vol, type = "sine") => {
      if (!on || !ensure()) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + dur);
      env(g, t, 0.005, dur, vol); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05);
    };
    const rev = () => { // engine: two detuned saws through a low-pass, pitch climbing then shifting
      if (!on || !ensure()) return; const t = ctx.currentTime, out = ctx.createGain(), lp = ctx.createBiquadFilter();
      lp.type = "lowpass"; lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(2400, t + 1.1);
      env(out, t, 0.08, 1.5, 0.22); lp.connect(out).connect(ctx.destination);
      [0, 7].forEach((det) => { const o = ctx.createOscillator(); o.type = "sawtooth"; o.detune.value = det;
        o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.7); o.frequency.exponentialRampToValueAtTime(180, t + 0.78); o.frequency.exponentialRampToValueAtTime(330, t + 1.4);
        o.connect(lp); o.start(t); o.stop(t + 1.7); });
    };
    const btn = document.getElementById("snd");
    const paint = () => { if (btn) { btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", on); btn.title = on ? "Sound on" : "Sound off"; } };
    paint();
    if (btn) btn.addEventListener("click", () => { api.toggle(); });
    const api = {
      get on() { return on; },
      toggle() { on = !on; store.set("pf-sound", on ? "1" : "0"); paint(); if (on) { ensure(); blip(880, 0.12, 0.08); } return on; },
      tick: () => blip(1400, 0.04, 0.025, "triangle"),
      hover: () => blip(2200, 0.03, 0.012, "sine"),
      light: () => blip(420, 0.18, 0.06, "square"),
      rev,
    };
    // small ticks on things you can press
    document.addEventListener("pointerover", (e) => { const t = e.target.closest("a, button, .proj"); if (t && !t.contains(e.relatedTarget)) api.hover(); });
    document.addEventListener("click", (e) => { if (e.target.closest("a, button")) api.tick(); });
    return api;
  })());

  /* ---------- headings decode from glyphs when they scroll into view ---------- */
  const GLYPHS = "01<>/#%&$*{}=+";
  function decode(el) {
    if (el.dataset.dec) return; el.dataset.dec = "1";
    if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim()); // screen readers get the real words while it scrambles
    const nodes = []; const walk = (n) => { n.childNodes.forEach((c) => c.nodeType === 3 ? c.textContent.trim() && nodes.push(c) : walk(c)); }; walk(el);
    const orig = nodes.map((n) => n.textContent), total = orig.join("").length; let t0 = null;
    const step = (now) => {
      if (!t0) t0 = now; const t = (now - t0) / 1000; let k = 0, done = true;
      nodes.forEach((n, ni) => {
        let s = "";
        for (const ch of orig[ni]) {
          const lock = 0.05 + (k / total) * 0.55; k++;
          if (ch === " " || t >= lock) s += ch; else { done = false; s += t < lock - 0.3 ? " " : GLYPHS[Math.floor(hash(k, Math.floor(t * 30)) * GLYPHS.length)]; }
        }
        n.textContent = s;
      });
      if (!done) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  if (!REDUCE) {
    const heads = document.querySelectorAll("h2.os, .ch h3, .case h1, .case h2");
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { decode(e.target); io.unobserve(e.target); } }), { threshold: 0.4 });
    heads.forEach((h) => io.observe(h));
  }

  /* ---------- magnetic buttons ---------- */
  if (FINE && !REDUCE) {
    const mags = document.querySelectorAll(".cta, #final .links a, nav .burger, #snd, .case .btn, #lskip");
    let mx = 0, my = 0, idle = 0, running = false, off = false;
    const st = new Map();
    addEventListener("pf:lite", () => { off = true; mags.forEach((m) => (m.style.translate = "")); });
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; idle = 0; if (!running && !off) { running = true; requestAnimationFrame(loop); } }, { passive: true });
    // runs only while the pointer moves and the buttons are still springing back
    const loop = () => {
      if (off) return (running = false);
      let moving = false;
      mags.forEach((m) => {
        const r = m.getBoundingClientRect(); if (!r.width) return;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy), R = Math.max(r.width, r.height) * 1.1;
        const s = st.get(m) || { x: 0, y: 0 }, pull = d < R ? 1 - d / R : 0;
        const nx = s.x + (dx * 0.35 * pull - s.x) * 0.18, ny = s.y + (dy * 0.35 * pull - s.y) * 0.18;
        if (Math.abs(nx - s.x) > 0.01 || Math.abs(ny - s.y) > 0.01) { moving = true; s.x = nx; s.y = ny; st.set(m, s); m.style.translate = `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`; }
      });
      if (moving || ++idle < 30) requestAnimationFrame(loop); else running = false;
    };
  }

  /* ---------- lap timer: scroll progress as a lap time ---------- */
  const lap = document.getElementById("lap");
  if (lap) {
    const bar = lap.querySelector("i"), time = lap.querySelector("b"), LAP = 92.417; // a full scroll = one lap
    const upd = () => {
      const max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? clamp(scrollY / max) : 0, s = p * LAP;
      bar.style.transform = `scaleX(${p})`;
      time.textContent = `${Math.floor(s / 60)}:${(s % 60).toFixed(3).padStart(6, "0")}`;
    };
    addEventListener("scroll", upd, { passive: true }); upd();
  }

  /* ---------- pixel page transitions ---------- */
  const veil = document.createElement("canvas");
  veil.id = "veil"; document.body.appendChild(veil);
  const vx = veil.getContext("2d"), DPR = Math.min(2, devicePixelRatio || 1);
  function paint(k, reverse) { // k 0..1: share of the screen covered
    veil.width = innerWidth * DPR; veil.height = innerHeight * DPR;
    const cs = (innerWidth < 700 ? 34 : 56) * DPR, cols = Math.ceil(veil.width / cs), rows = Math.ceil(veil.height / cs);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const n = hash(c, r) * 0.55 + (reverse ? 1 - c / cols : c / cols) * 0.45;
      if (n > k * 1.05) continue;
      vx.fillStyle = n > k * 1.05 - 0.04 && hash(r, c) > 0.7 ? "#00d7c3" : "#07080a";
      vx.fillRect(c * cs, r * cs, cs + 1, cs + 1);
    }
  }
  const anim = (dur, fn) => new Promise((res) => { const t0 = performance.now(); const f = (now) => { const k = clamp((now - t0) / dur); fn(k); k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
  PF.go = async (href) => {
    if (REDUCE) return (location.href = href);
    try { sessionStorage.setItem("pf-veil", "1"); } catch (e) {}
    veil.style.display = "block"; sound.light();
    await anim(520, (k) => paint(k));
    location.href = href;
  };
  // arriving through a transition: uncover
  if (sessionStorage && (() => { try { return sessionStorage.getItem("pf-veil") === "1"; } catch (e) { return false; } })()) {
    try { sessionStorage.removeItem("pf-veil"); } catch (e) {}
    veil.style.display = "block"; paint(1);
    anim(600, (k) => paint(1 - k, true)).then(() => (veil.style.display = "none"));
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-go]"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (a.dataset.vt && PF.vt) return; // the browser morphs the card into the case page
    e.preventDefault(); try { sessionStorage.setItem("pf-veil", "1"); } catch (er) {} PF.go(a.getAttribute("href"));
  });
  addEventListener("pageshow", (e) => { if (e.persisted) veil.style.display = "none"; }); // back button from bfcache

  /* ---------- konami code -> mini game ---------- */
  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let ki = 0;
  addEventListener("keydown", (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    ki = k === KONAMI[ki] ? ki + 1 : k === KONAMI[0] ? 1 : 0;
    if (ki === KONAMI.length) { ki = 0; PF.game && PF.game(); }
  });
})();
