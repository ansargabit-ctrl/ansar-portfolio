// Gallery of works as a real WebGL corridor (desktop). One canvas, renders only while something moves.
// Scroll walks the camera down the hall; hover lifts a piece; click opens it.
import * as THREE from "three";

const stage = document.querySelector("#gallery .stage"), section = document.getElementById("gallery");
const WORKS = window.PF_WORKS || [];
if (stage && WORKS.length && matchMedia("(min-width:901px)").matches) {
  const start = () => { try { init(); } catch (e) { console.warn("gallery 3d off:", e); } };
  (document.fonts ? Promise.race([document.fonts.load('700 64px "Schibsted Grotesk"'), new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve()).then(start);
}

function init() {
  const canvas = document.createElement("canvas"); canvas.id = "gal3d"; stage.prepend(canvas);
  document.documentElement.classList.add("gl-gallery");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const BG = 0xefede8, NEON = 0xff4f12;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(BG); scene.fog = new THREE.Fog(BG, 12, 44);
  const cam = new THREE.PerspectiveCamera(58, 1, 0.1, 120);

  const W = 11, H = 6.4, L = 64;
  const plane = (w, h, color) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color }));
  const floor = plane(W, L, 0xdcd9d2); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -H / 2, -L / 2 + 4); scene.add(floor);
  const ceil = plane(W, L, 0xf4f2ee); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H / 2, -L / 2 + 4); scene.add(ceil);
  [-1, 1].forEach((s) => {
    const wall = plane(L, H, 0xe8e5df); wall.rotation.y = -s * Math.PI / 2; wall.position.set(s * W / 2, 0, -L / 2 + 4); scene.add(wall);
    [H / 2 - 0.3, -H / 2 + 0.3].forEach((y) => { const band = plane(L, 0.02, 0x121212); band.rotation.y = -s * Math.PI / 2; band.position.set(s * (W / 2 - 0.01), y, -L / 2 + 4); scene.add(band); });
  });

  // text on a canvas texture (marker font)
  function textTex(lines, w, h, opts = {}) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
    if (opts.bg) { x.fillStyle = opts.bg; x.fillRect(0, 0, w, h); }
    lines.forEach(([t, font, color, y]) => { x.font = font; x.fillStyle = color; x.textAlign = opts.align || "left"; x.textBaseline = "middle"; x.fillText(t, opts.align === "center" ? w / 2 : 24, y); });
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
  }

  const loader = new THREE.TextureLoader(), hits = [], pieces = [];
  const step = (L - 14) / Math.ceil(WORKS.length / 2);
  WORKS.forEach((w, i) => {
    const side = i % 2 === 0 ? -1 : 1, z = -4 - Math.floor(i / 2) * step - (side > 0 ? step / 2 : 0);
    const g = new THREE.Group(); g.position.set(side * (W / 2 - 0.06), 0.25, z); g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(g);
    const PW = 3.6, PH = 2.6;
    const frame = plane(PW + 0.04, PH + 0.04, 0x121212); frame.position.z = 0.005; g.add(frame);
    const glow = plane(PW + 0.2, PH + 0.2, NEON); glow.visible = false; glow.position.z = 0; g.add(glow);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ color: 0xdcd9d2 })); pic.position.z = 0.012; g.add(pic);
    loader.load(w[2], (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const ia = t.image.width / t.image.height, pa = PW / PH; // cover, anchored to the top
      if (ia > pa) { t.repeat.set(pa / ia, 1); t.offset.set((1 - pa / ia) / 2, 0); } else { t.repeat.set(1, ia / pa); t.offset.set(0, 1 - ia / pa); }
      pic.material = new THREE.MeshBasicMaterial({ map: t }); dirty = true;
      idle(() => renderer.initTexture(t)); }); // upload to the GPU now, not on the first frame you see
    const label = new THREE.Mesh(new THREE.PlaneGeometry(PW, 0.82), new THREE.MeshBasicMaterial({ map: textTex([[w[0], '700 60px "Schibsted Grotesk"', "#121212", 62], [w[1], '400 25px "IBM Plex Mono", monospace', "#6f6c66", 134]], 1024, 230), transparent: true }));
    label.position.set(0, -PH / 2 - 0.62, 0.012); g.add(label);
    pic.userData = { i, g, glow }; hits.push(pic); pieces.push({ g, glow, lift: 0, target: 0 });
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: textTex([["End of the hall.", '700 150px "Schibsted Grotesk"', "#121212", 360], ["MORE ON GITHUB.COM/ANSARGABIT-CTRL →", '400 38px "IBM Plex Mono", monospace', "#ff4f12", 520]], 1600, 900, { align: "center", bg: "#e8e5df" }) }));
  back.position.set(0, 0, -L + 4.02); scene.add(back);

  // ---------- size, scroll glide, hover, click ----------
  let dirty = true, vis = false, g = 0, gT = 0, mx = 0, my = 0, sx = 0, sy = 0, hover = -1;
  const size = () => { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true; kick(); };
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (vis) { dirty = true; kick(); } }, { rootMargin: "200px" }).observe(stage);
  const targetP = () => { const r = section.getBoundingClientRect(); return Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))); };
  addEventListener("scroll", kick, { passive: true });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    mx = ndc.x; my = ndc.y; ray.setFromCamera(ndc, cam);
    const hit = ray.intersectObjects(hits)[0], h = hit ? hit.object.userData.i : -1;
    if (h !== hover) { hover = h; canvas.style.cursor = h >= 0 ? "pointer" : ""; pieces.forEach((p, i) => (p.target = i === h ? 1 : 0)); }
    kick();
  });
  canvas.addEventListener("pointerleave", () => { hover = -1; pieces.forEach((p) => (p.target = 0)); kick(); });
  canvas.addEventListener("click", () => { if (hover < 0) return; const href = WORKS[hover][3]; href.startsWith("http") ? window.open(href, "_blank", "noopener") : (location.href = href); });

  let raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame() {
    raf = 0; if (!vis) return;
    gT = targetP();
    let moving = false;
    const dg = gT - g; g += dg * (window.__lenis ? 1 : 0.35); if (Math.abs(dg) < 0.0002) g = gT; else moving = true;
    sx += (mx - sx) * 0.08; sy += (my - sy) * 0.08; if (Math.abs(mx - sx) + Math.abs(my - sy) > 0.001) moving = true;
    pieces.forEach((p) => { const d = p.target - p.lift; if (Math.abs(d) > 0.001) { p.lift += d * 0.18; moving = true; } else p.lift = p.target;
      p.g.scale.setScalar(1 + p.lift * 0.06); p.glow.visible = p.lift > 0.02; });
    const z = 6 - g * (L - 14);
    cam.position.set(sx * 0.35, 0.2 + sy * 0.2, z); cam.lookAt(sx * 1.6, 0.1 + sy * 0.8, z - 10);
    renderer.render(scene, cam); dirty = false;
    if (moving) kick();
  }
  document.fonts && document.fonts.ready.then(() => { // labels were drawn before the marker font arrived: redraw them
    dirty = true; kick();
  });
  size();
  idle(() => { renderer.compile(scene, cam); renderer.render(scene, cam); }); // warm up shaders before the hall is on screen
}
function idle(fn) { (window.requestIdleCallback || ((f) => setTimeout(f, 60)))(fn, { timeout: 1500 }); }
