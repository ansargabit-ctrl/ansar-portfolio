// Low-poly open-wheel race car, built from primitives. Nose points to +z, wheels sit on y = 0, ~1 unit long.
// Shared by the 3D season track and the pit-wall turntable.
import * as THREE from "three";

export function buildCar() {
  const car = new THREE.Group();
  const M = {
    body: new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.32, metalness: 0.65 }),
    white: new THREE.MeshStandardMaterial({ color: 0xc9ced3, roughness: 0.35, metalness: 0.3 }),
    teal: new THREE.MeshStandardMaterial({ color: 0x00a898, roughness: 0.3, metalness: 0.4, emissive: 0x00d7c3, emissiveIntensity: 0.12 }),
    carbon: new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.6, metalness: 0.3 }),
    tyre: new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 0.92 }),
  };
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); car.add(m); return m; };

  // monocoque + nose: one side profile, extruded across the width
  const prof = new THREE.Shape();
  prof.moveTo(0.58, 0.055); prof.lineTo(0.5, 0.075); prof.quadraticCurveTo(0.22, 0.12, 0.12, 0.14);
  prof.lineTo(0.02, 0.15); prof.lineTo(-0.02, 0.2); prof.quadraticCurveTo(-0.1, 0.245, -0.2, 0.2);
  prof.quadraticCurveTo(-0.36, 0.15, -0.47, 0.1); prof.lineTo(-0.47, 0.05); prof.lineTo(0.58, 0.04); prof.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(prof, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 10 });
  bodyGeo.translate(0, 0, -0.065); bodyGeo.rotateY(-Math.PI / 2); // profile x -> car z
  // taper the nose: squeeze width toward the front
  const pa = bodyGeo.attributes.position;
  for (let i = 0; i < pa.count; i++) { const z = pa.getZ(i), k = z > 0.12 ? 1 - Math.min(1, (z - 0.12) / 0.46) * 0.62 : 1; pa.setX(i, pa.getX(i) * k); }
  bodyGeo.computeVertexNormals();
  add(bodyGeo, M.body);
  // teal stripe along the spine and a white nose tip
  add(new THREE.BoxGeometry(0.03, 0.006, 0.62), M.teal, 0, 0.16, 0.12, -0.12);
  add(new THREE.BoxGeometry(0.05, 0.03, 0.08), M.white, 0, 0.06, 0.55);

  // cockpit opening + halo
  add(new THREE.BoxGeometry(0.075, 0.02, 0.13), M.carbon, 0, 0.155, 0.04);
  const halo = add(new THREE.TorusGeometry(0.06, 0.008, 6, 20, Math.PI), M.carbon, 0, 0.17, 0.04, -Math.PI / 2, 0, 0);
  halo.scale.set(1, 1.25, 1);
  add(new THREE.CylinderGeometry(0.006, 0.008, 0.06, 6), M.carbon, 0, 0.19, 0.11, 0.5);

  // sidepods: trapezoids that narrow toward the back
  const pod = new THREE.Shape(); pod.moveTo(0.12, 0); pod.lineTo(0.12, 0.09); pod.lineTo(-0.05, 0.1); pod.lineTo(-0.3, 0.05); pod.lineTo(-0.3, 0); pod.closePath();
  const podGeo = new THREE.ExtrudeGeometry(pod, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
  podGeo.rotateY(-Math.PI / 2);
  [1, -1].forEach((s) => { const p = add(podGeo, M.body, s * (s > 0 ? 0.135 : 0.065), 0.035, 0); p.scale.x = 1; });
  [1, -1].forEach((s) => add(new THREE.BoxGeometry(0.004, 0.05, 0.05), M.teal, s * 0.105, 0.09, 0.11)); // intake edges

  // engine cover fin
  const fin = new THREE.Shape(); fin.moveTo(-0.05, 0); fin.lineTo(-0.1, 0.09); fin.lineTo(-0.42, 0.05); fin.lineTo(-0.42, 0); fin.closePath();
  const finGeo = new THREE.ExtrudeGeometry(fin, { depth: 0.006, bevelEnabled: false }); finGeo.rotateY(-Math.PI / 2); finGeo.translate(0.003, 0, 0);
  add(finGeo, M.teal, 0, 0.19, 0);

  // floor
  add(new THREE.BoxGeometry(0.34, 0.012, 0.72), M.carbon, 0, 0.03, -0.04);

  // front wing: main plane, two flaps, endplates
  add(new THREE.BoxGeometry(0.5, 0.008, 0.07), M.carbon, 0, 0.03, 0.6);
  add(new THREE.BoxGeometry(0.46, 0.006, 0.04), M.teal, 0, 0.045, 0.575, -0.35);
  add(new THREE.BoxGeometry(0.44, 0.005, 0.03), M.white, 0, 0.06, 0.56, -0.55);
  [1, -1].forEach((s) => add(new THREE.BoxGeometry(0.006, 0.06, 0.1), M.carbon, s * 0.25, 0.05, 0.6));

  // rear wing: two elements, endplates, pylon
  add(new THREE.BoxGeometry(0.3, 0.01, 0.075), M.carbon, 0, 0.27, -0.47, 0.18);
  add(new THREE.BoxGeometry(0.3, 0.008, 0.045), M.teal, 0, 0.3, -0.5, 0.5);
  [1, -1].forEach((s) => add(new THREE.BoxGeometry(0.008, 0.13, 0.14), M.body, s * 0.152, 0.24, -0.48));
  add(new THREE.BoxGeometry(0.012, 0.13, 0.03), M.carbon, 0, 0.2, -0.46);
  add(new THREE.BoxGeometry(0.22, 0.04, 0.03), M.carbon, 0, 0.07, -0.5); // diffuser lip

  // wheels with teal rims; rear ones wider
  const wheel = (x, z, w) => {
    const g = new THREE.Group();
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, w, 22), M.tyre); t.rotation.z = Math.PI / 2; g.add(t);
    [1, -1].forEach((s) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 20), M.teal); r.rotation.y = Math.PI / 2; r.position.x = s * (w / 2 + 0.001); g.add(r); });
    g.position.set(x, 0.075, z); car.add(g); return g;
  };
  const wheels = [wheel(0.22, 0.36, 0.08), wheel(-0.22, 0.36, 0.08), wheel(0.23, -0.34, 0.1), wheel(-0.23, -0.34, 0.1)];
  // suspension arms
  const arm = (x, z, y, len, rz) => add(new THREE.CylinderGeometry(0.004, 0.004, len, 5), M.carbon, x, y, z, 0, 0, rz);
  [1, -1].forEach((s) => { arm(s * 0.13, 0.36, 0.1, 0.18, Math.PI / 2 + s * 0.25); arm(s * 0.13, 0.33, 0.07, 0.18, Math.PI / 2); arm(s * 0.14, -0.34, 0.11, 0.18, Math.PI / 2 + s * 0.2); });

  car.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  car.userData.wheels = wheels;
  return car;
}
