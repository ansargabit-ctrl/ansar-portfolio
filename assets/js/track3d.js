// 3D "season so far": the 2026 circuit in three.js, a low-poly car driven by scroll, chase camera, month boards.
// Scroll progress comes from the page (window.__seasonK, set by season() in index.html).
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { buildCar } from "./car.js";

const pin = document.querySelector("#season .pin"), svgPath = document.getElementById("tBase");
const MOBILE = matchMedia("(max-width:900px)").matches;
if (pin && svgPath && !MOBILE) { // phones keep the 2D svg track
  try { init(); } catch (e) { console.warn("3D track off:", e); }
}

function init() {
  const canvas = document.createElement("canvas");
  canvas.id = "track3d";
  pin.insertBefore(canvas, pin.querySelector(".head"));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(MOBILE ? 1.5 : 2, devicePixelRatio));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07080a, 0.028);
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 200);

  // --- the circuit: sample the 2D SVG path, lift it into 3D with gentle elevation ---
  const L = svgPath.getTotalLength(), N = 320, pts = [];
  for (let i = 0; i < N; i++) {
    const p = svgPath.getPointAtLength((i / N) * L), u = i / N;
    pts.push(new THREE.Vector3((p.x - 500) / 38, Math.sin(u * Math.PI * 4) * 0.35 + Math.sin(u * Math.PI * 2 + 1) * 0.25, (p.y - 290) / 38));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true, "centripetal");
  const SEG = 900, up = new THREE.Vector3(0, 1, 0);
  function ribbon(width, offset, y) { // flat strip along the curve; offset shifts it sideways (for kerbs)
    const pos = [], idx = [], uv = [];
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG, p = curve.getPointAt(u % 1), t = curve.getTangentAt(u % 1), n = new THREE.Vector3().crossVectors(t, up).normalize();
      const a = p.clone().addScaledVector(n, offset - width / 2), b = p.clone().addScaledVector(n, offset + width / 2);
      pos.push(a.x, a.y + y, a.z, b.x, b.y + y, b.z); uv.push(u, 0, u, 1);
      if (i < SEG) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals(); return g;
  }
  const W = 0.62;
  const road = new THREE.Mesh(ribbon(W, 0, 0), new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.85, metalness: 0.1, side: THREE.DoubleSide }));
  scene.add(road);
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xd9dde0, side: THREE.DoubleSide });
  scene.add(new THREE.Mesh(ribbon(0.045, -W / 2, 0.004), edgeMat), new THREE.Mesh(ribbon(0.045, W / 2, 0.004), edgeMat));
  // completed part of the lap: a teal strip whose draw range follows the scroll
  const progGeo = ribbon(W * 0.82, 0, 0.008);
  const prog = new THREE.Mesh(progGeo, new THREE.MeshBasicMaterial({ color: 0x00b8a8, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
  scene.add(prog);
  // start/finish line
  const sf = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.14), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  { const p = curve.getPointAt(0), t = curve.getTangentAt(0); sf.position.copy(p).add(new THREE.Vector3(0, 0.012, 0)); sf.lookAt(p.clone().add(up)); sf.rotation.z = Math.atan2(t.x, t.z); scene.add(sf); }

  // ground: dark plane with a fading grid
  const grid = new THREE.GridHelper(80, 80, 0x1d2228, 0x14181c); grid.position.y = -0.6; scene.add(grid);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(6, 12, 4); scene.add(key);
  const tealL = new THREE.PointLight(0x00d7c3, 1.4, 3, 1.8); scene.add(tealL);

  // --- the car (assets/js/car.js) ---
  const car = buildCar();
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.35, metalness: 0.7 }); // board poles
  const glow = new THREE.PointLight(0x00d7c3, 0.6, 1.2); glow.position.set(0, 0.1, -0.4); car.add(glow);
  car.scale.setScalar(0.62);
  scene.add(car);

  // --- month boards beside the track ---
  const MONTHS = [["FEB", "LIGHTS OUT"], ["MAR", "WORLDSKILLS"], ["APR", "FULL STACK"], ["MAY", "PIT STOP"], ["JUN", "TEMPLATES"], ["JUL", "FIRST CLIENT"], ["AUG", "COOLDOWN"], ["SEP", "APP A DAY"], ["OCT", "NODE → GO"], ["NOV", "HACKATHONS"], ["DEC", "WSK 2026"]];
  const boards = MONTHS.map(([m, s], i) => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const x = c.getContext("2d");
    const draw = (on) => {
      x.clearRect(0, 0, 512, 256);
      x.fillStyle = on ? "rgba(0,215,195,.16)" : "rgba(10,12,14,.85)"; x.fillRect(0, 0, 512, 256);
      x.strokeStyle = on ? "#00d7c3" : "#3a4047"; x.lineWidth = 6; x.strokeRect(3, 3, 506, 250);
      x.fillStyle = on ? "#00d7c3" : "#ffffff"; x.font = "700 110px Oswald, Impact, sans-serif"; x.textBaseline = "top"; x.fillText(m, 28, 18);
      x.fillStyle = on ? "#ffffff" : "#8a9096"; x.font = "600 36px 'JetBrains Mono', monospace"; x.fillText(s, 30, 170);
    };
    draw(false);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
    const u = (i + 0.5) / MONTHS.length, p = curve.getPointAt(u), t = curve.getTangentAt(u), n = new THREE.Vector3().crossVectors(t, up).normalize();
    const side = i % 2 ? 1 : -1;
    mesh.position.copy(p).addScaledVector(n, side * 1.25).add(new THREE.Vector3(0, 0.75, 0));
    mesh.lookAt(p.clone().addScaledVector(n, side * 4).add(new THREE.Vector3(0, 0.75, 0)).addScaledVector(t, -6));
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.75, 0.03), dark); pole.position.copy(mesh.position).add(new THREE.Vector3(0, -0.56, 0));
    scene.add(mesh, pole);
    return { u, draw, tex, on: false };
  });

  const comp = new EffectComposer(renderer);
  comp.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.35, 0.82);
  comp.addPass(bloom); comp.addPass(new OutputPass());

  function resize() {
    const w = pin.clientWidth, h = pin.clientHeight;
    renderer.setSize(w, h, false); comp.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  resize(); addEventListener("resize", resize);
  document.documentElement.classList.add("track-3d");

  // camera: overhead at the start and the end, chase cam in between
  const overheadPos = new THREE.Vector3(0, 19, 15), overheadLook = new THREE.Vector3(0, 0, 0.5);
  const camPos = overheadPos.clone(), camLook = overheadLook.clone(), lastCam = new THREE.Vector3(1e9, 0, 0), prevCam = new THREE.Vector3();
  let kS = 0, visible = true, lite = !!window.__lite, dirty = true;
  const goLite = () => { lite = true; renderer.setPixelRatio(1); resize(); dirty = true; }; // weak device: no bloom, 1x pixels
  if (lite) goLite(); addEventListener("pf:lite", goLite);
  addEventListener("resize", () => (dirty = true));
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { rootMargin: "100px" }).observe(pin);
  const smooth = (x) => x * x * (3 - 2 * x);

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;
    const k = Math.max(0, Math.min(1, window.__seasonK || 0));
    // nothing moving (car parked, camera settled): skip the frame
    if (!dirty && Math.abs(k - kS) < 1e-5 && camPos.distanceToSquared(lastCam) < 1e-8) return;
    dirty = false;
    kS += (k - kS) * 0.12;
    const u = kS * 0.999, p = curve.getPointAt(u), t = curve.getTangentAt(u);
    car.position.copy(p).add(new THREE.Vector3(0, 0.01, 0));
    car.lookAt(p.clone().add(t));
    car.userData.wheels.forEach((w) => (w.rotation.x = u * 900));
    tealL.position.copy(p).add(new THREE.Vector3(0, 0.5, 0));
    progGeo.setDrawRange(0, Math.floor(u * SEG) * 6);

    // chase position: behind and above the car, a little to the outside
    const n = new THREE.Vector3().crossVectors(t, up).normalize();
    const chasePos = p.clone().addScaledVector(t, -3.6).addScaledVector(n, 1.4).add(new THREE.Vector3(0, 2.1, 0));
    const chaseLook = p.clone().addScaledVector(t, 2.2).add(new THREE.Vector3(0, 0.05, 0));
    const inn = smooth(Math.min(1, Math.max(0, (kS - 0.02) / 0.1))), out = smooth(Math.min(1, Math.max(0, (kS - 0.9) / 0.1)));
    const c = inn * (1 - out);
    const tp = overheadPos.clone().lerp(chasePos, c), tl = overheadLook.clone().lerp(chaseLook, c);
    camPos.lerp(tp, 0.1); camLook.lerp(tl, 0.12);
    cam.position.copy(camPos); cam.lookAt(camLook);

    boards.forEach((b) => { const on = u >= b.u - 0.01; if (on !== b.on) { b.on = on; b.draw(on); b.tex.needsUpdate = true; } });
    lastCam.copy(prevCam); prevCam.copy(camPos);
    lite ? renderer.render(scene, cam) : comp.render();
  }
  requestAnimationFrame(frame);
}
