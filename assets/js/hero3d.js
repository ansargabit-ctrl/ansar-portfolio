// 3D hero: the portrait canvas (photo <-> ASCII, drawn by index.html) becomes the texture of a displaced plane.
// A depth map built from the cut-out's alpha makes it tilt like a relief when the mouse moves.
import * as THREE from "three";

const hero = document.getElementById("hero"), src = document.getElementById("me");
const FINE = matchMedia("(pointer: fine)").matches, REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (hero && src && FINE && !REDUCE) {
  const img = new Image(); img.src = "assets/car_cut.webp";
  img.decode().then(() => { try { init(depthFrom(img)); } catch (e) { console.warn("3D hero off:", e); } }).catch(() => {});
}

// pseudo depth: the silhouette, blurred a lot (body bulges toward the camera), plus a bump around the face
function depthFrom(img) {
  const w = 96, h = Math.round(96 * img.naturalHeight / img.naturalWidth);
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d"); x.drawImage(img, 0, 0, w, h);
  const a = x.getImageData(0, 0, w, h).data; // throws on file:// pages: then we simply stay 2D
  let d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = a[i * 4 + 3] / 255;
  for (let pass = 0; pass < 10; pass++) { // repeated box blur ~ gaussian
    const o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x2 = 0; x2 < w; x2++) {
      let s = 0, n = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x2 + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h) { s += d[Y * w + X]; n++; } }
      o[y * w + x2] = s / n;
    }
    d = o;
  }
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x2 = 0; x2 < w; x2++) {
    const i = y * w + x2, fx = (x2 / w - 0.5) / 0.22, fy = (y / h - 0.33) / 0.2; // face sits in the upper middle
    const face = Math.exp(-(fx * fx + fy * fy)) * 0.35;
    const v = Math.min(1, d[i] * 0.85 + face * (a[i * 4 + 3] / 255));
    out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = v * 255; out[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(out, w, h); t.flipY = true; t.needsUpdate = true; t.magFilter = t.minFilter = THREE.LinearFilter;
  return t;
}

function init(depth) {
  const gl = document.createElement("canvas");
  gl.id = "me3d"; hero.insertBefore(gl, src.nextSibling);
  const renderer = new THREE.WebGLRenderer({ canvas: gl, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 10000);
  const tex = new THREE.CanvasTexture(src); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { map: { value: tex }, depth: { value: depth }, amp: { value: 70 }, tilt: { value: new THREE.Vector2() } },
    vertexShader: `
      uniform sampler2D depth; uniform float amp; varying vec2 vUv; varying float vD;
      void main(){ vUv = uv; float d = texture2D(depth, uv).r; vD = d;
        vec3 p = position + vec3(0., 0., d * amp);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec2 tilt; varying vec2 vUv; varying float vD;
      void main(){ vec4 c = texture2D(map, vUv);
        c.a *= smoothstep(0.0, 0.16, vUv.x);             // same soft left edge as the 2D version
        c.rgb *= 0.92 + vD * 0.12 + dot(tilt, vec2(0.08, 0.05)) * vD; // light follows the tilt
        if (c.a < 0.01) discard; gl_FragColor = c; }`,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 120, 160), mat);
  scene.add(plane);
  src.classList.add("as-source"); // 2D canvas stays for pointer events and as the texture source

  let mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });

  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    cam.position.z = (h / 2) / Math.tan((cam.fov * Math.PI) / 360); // 1 world unit = 1 css px at z = 0
    cam.updateProjectionMatrix();
  }
  resize(); addEventListener("resize", resize);

  let lastV = "", lastRect = "", stopped = false;
  addEventListener("pf:lite", () => { stopped = true; gl.remove(); src.classList.remove("as-source"); }); // weak device: back to the flat portrait
  function frame() {
    if (stopped) return;
    requestAnimationFrame(frame);
    const hr = hero.getBoundingClientRect(); if (hr.bottom < 0) return;
    const r = src.getBoundingClientRect(); if (!r.width) return;
    // render only when the portrait changed, the canvas moved, or the tilt is still easing
    const v = src.dataset.v || "", rk = [r.left, r.top, r.width, r.height, hr.top].map(Math.round).join();
    const settling = Math.abs(mx - tx) > 1e-4 || Math.abs(my - ty) > 1e-4;
    if (v === lastV && rk === lastRect && !settling) return;
    const texDirty = v !== lastV; lastV = v; lastRect = rk;
    // follow the 2D canvas exactly (it moves with the parallax), centred in hero coordinates
    plane.scale.set(r.width, r.height, 1);
    plane.position.set(r.left - hr.left + r.width / 2 - hr.width / 2, -(r.top - hr.top + r.height / 2 - hr.height / 2), 0);
    tx += (mx - tx) * 0.07; ty += (my - ty) * 0.07;
    plane.rotation.y = tx * 0.5; plane.rotation.x = ty * 0.32;
    mat.uniforms.tilt.value.set(tx, -ty);
    if (texDirty) tex.needsUpdate = true;
    renderer.render(scene, cam);
  }
  frame();
}
