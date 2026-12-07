// Pit-wall turntable: the car slowly turns; drag to spin it. Renders only while visible.
import * as THREE from "three";
import { buildCar } from "./car.js";

const cv = document.getElementById("carStand");
if (cv) try { init(); } catch (e) { console.warn("car stand off:", e); }

function init() {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.__lite ? 1 : 1.5, devicePixelRatio));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  cam.position.set(1.7, 0.9, 1.9); cam.lookAt(0, 0.12, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x0a0b0d, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2, 3, 2); scene.add(key);
  const rim = new THREE.DirectionalLight(0x00d7c3, 3); rim.position.set(-2, 1.2, -2); scene.add(rim);
  const car = buildCar(); scene.add(car);
  // soft floor shadow + a turntable ring
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.75, 48), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 }));
  sh.rotation.x = -Math.PI / 2; sh.scale.set(1, 0.55, 1); scene.add(sh);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.815, 64), new THREE.MeshBasicMaterial({ color: 0x00d7c3, transparent: true, opacity: 0.5 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.001; scene.add(ring);

  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); };
  let visible = false, rot = 0.6, vel = 0.004, drag = null, raf = 0;
  const draw = () => { car.rotation.y = rot; renderer.render(scene, cam); };
  let odd = false;
  const loop = () => {
    raf = 0; if (!visible) return;
    odd = !odd; if (odd && !drag) { raf = requestAnimationFrame(loop); return; } // a slow turntable looks the same at 30 fps
    if (!drag) { rot += vel * 2; vel += (0.004 - vel) * 0.06; }
    draw(); if (!window.__lite || drag) raf = requestAnimationFrame(loop);
  };
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }).observe(cv);
  new ResizeObserver(size).observe(cv); size();
  cv.style.cursor = "grab"; cv.style.touchAction = "pan-y";
  cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, r: rot }; cv.setPointerCapture(e.pointerId); cv.style.cursor = "grabbing"; start(); });
  cv.addEventListener("pointermove", (e) => { if (!drag) return; const nr = drag.r + (e.clientX - drag.x) * 0.012; vel = nr - rot; rot = nr; });
  const end = () => { drag = null; cv.style.cursor = "grab"; vel = Math.max(-0.15, Math.min(0.15, vel)); };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
}
