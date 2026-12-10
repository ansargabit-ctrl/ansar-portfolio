// Projects on a curved 3D ring (desktop). Scroll turns the ring; hover lifts a card; click opens it.
// One canvas, renders only while something moves.
import * as THREE from "three";

const stage = document.querySelector("#gallery .stage"), section = document.getElementById("gallery");
const WORKS = window.PF_WORKS || [];
if (stage && WORKS.length && matchMedia("(min-width:901px)").matches) {
  const start = () => { try { init(); } catch (e) { console.warn("ring off:", e); } };
  (document.fonts ? Promise.race([document.fonts.load('600 40px "Geist"'), new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve()).then(start);
}
function idle(fn) { (window.requestIdleCallback || ((f) => setTimeout(f, 60)))(fn, { timeout: 1500 }); }

function init() {
  const canvas = document.createElement("canvas"); canvas.id = "gal3d"; stage.prepend(canvas);
  document.documentElement.classList.add("gl-gallery");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x06070a, 8, 17);
  const cam = new THREE.PerspectiveCamera(46, 1, 0.1, 60);
  const ORANGE = 0x3d66ff, R = 9, STEP = 0.48, PW = 3.6, PH = 2.25, RISE = 0.32; // covers are 16:10 — same ratio, nothing cropped

  function textTex(lines, w, h) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
    lines.forEach(([t, font, color, y, align]) => { x.font = font; x.fillStyle = color; x.textAlign = align || "left"; x.textBaseline = "middle"; x.fillText(t, align === "right" ? w - 4 : 4, y); });
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
  }
  const ring = new THREE.Group(); ring.position.y = -0.75; scene.add(ring);
  const loader = new THREE.TextureLoader(), hits = [], cards = [];
  WORKS.forEach((w, i) => {
    const a = i * STEP, g = new THREE.Group();
    g.position.set(Math.sin(a) * R, -i * RISE, -Math.cos(a) * R); g.lookAt(0, -i * RISE, 0); ring.add(g); // slow spiral: no overlap after a full turn
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ color: 0x121520 })); g.add(pic);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(PW + 0.08, PH + 0.08)), new THREE.LineBasicMaterial({ color: 0x4a5168 })); edge.position.z = 0.002; g.add(edge);
    loader.load(w[2], (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const ia = t.image.width / t.image.height, pa = PW / PH;
      if (ia > pa) { t.repeat.set(pa / ia, 1); t.offset.set((1 - pa / ia) / 2, 0); } else { t.repeat.set(1, ia / pa); t.offset.set(0, 1 - ia / pa); }
      pic.material = new THREE.MeshBasicMaterial({ map: t }); idle(() => renderer.initTexture(t)); kick(); });
    const n = String(i + 1).padStart(2, "0");
    const label = new THREE.Mesh(new THREE.PlaneGeometry(PW, 0.5), new THREE.MeshBasicMaterial({ transparent: true, map: textTex([[w[0], '600 46px "Geist"', "#f2f2f2", 40], [w[1].charAt(0) + w[1].slice(1).toLowerCase().replace(/go|react|express|python|telegram|ai/g, (m) => ({ go: "Go", react: "React", express: "Express", python: "Python", telegram: "Telegram", ai: "AI" })[m]), '400 26px "Geist"', "#8a91a3", 94]], 1024, 150) }));
    label.position.set(0, -PH / 2 - 0.36, 0); g.add(label);
    pic.userData.i = i; hits.push(pic); cards.push({ g, edge, lift: 0, target: 0 });
  });

  let vis = false, rot = 0, mx = 0, my = 0, sx = 0, sy = 0, hover = -1, raf = 0;
  const total = (WORKS.length - 1) * STEP;
  const size = () => { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); kick(); };
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (vis) kick(); }, { rootMargin: "200px" }).observe(stage);
  const targetP = () => { const r = section.getBoundingClientRect(); return Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))); };
  addEventListener("scroll", kick, { passive: true });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    mx = ndc.x; my = ndc.y; ray.setFromCamera(ndc, cam);
    const hit = ray.intersectObjects(hits)[0], h = hit ? hit.object.userData.i : -1;
    if (h !== hover) { hover = h; canvas.style.cursor = h >= 0 ? "pointer" : ""; cards.forEach((c, i) => (c.target = i === h ? 1 : 0)); }
    kick();
  });
  canvas.addEventListener("pointerleave", () => { hover = -1; cards.forEach((c) => (c.target = 0)); kick(); });
  canvas.addEventListener("click", () => { if (hover < 0) return; const href = WORKS[hover][3]; href.startsWith("http") ? window.open(href, "_blank", "noopener") : (location.href = href); });
  const counter = document.getElementById("ringNo");

  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame() {
    raf = 0; if (!vis) return;
    let moving = false;
    const t = targetP() * total, d = t - rot; rot += d * (window.__lenis ? 1 : 0.3); if (Math.abs(d) < 0.0005) rot = t; else moving = true;
    sx += (mx - sx) * 0.08; sy += (my - sy) * 0.08; if (Math.abs(mx - sx) + Math.abs(my - sy) > 0.001) moving = true;
    cards.forEach((c) => { const k = c.target - c.lift; if (Math.abs(k) > 0.001) { c.lift += k * 0.18; moving = true; } else c.lift = c.target;
      c.g.scale.setScalar(1 + c.lift * 0.07); c.edge.material.color.setHex(c.lift > 0.3 ? ORANGE : 0x4a5168); });
    ring.rotation.y = rot; ring.position.y = -0.75 + (rot / STEP) * RISE;
    if (counter) counter.textContent = String(Math.round(rot / STEP) + 1).padStart(2, "0");
    cam.position.set(sx * 0.4, 0.25 + sy * 0.25, 0); cam.lookAt(sx * 0.8, 0.1 + sy * 0.4, -10);
    renderer.render(scene, cam);
    if (moving) kick();
  }
  size();
  idle(() => { renderer.compile(scene, cam); renderer.render(scene, cam); }); // warm up before it is on screen
}
