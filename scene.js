// Three small 3D sets: the desk, the particle portrait and the server room.
import * as T from './vendor/three.bundle.js';
import { createAvatar } from './avatar.js';
import { laptopCode } from './content.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const BLUE = '#5b9bff', VIOLET = '#a48bff';

const std = (color, roughness = 0.7, extra = {}) => new T.MeshStandardMaterial({ color, roughness, ...extra });
const glow = (color, power = 1.6) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) });
const box = (w, h, d, r = 0.01) => new T.RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

function put(parent, geo, material, x = 0, y = 0, z = 0, shadow = true) {
  const mesh = new T.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function lights(scene, { key = 2.6, fill = 0.5, target = V(0, 0.9, 0), from = V(1.6, 3.2, 2.6) } = {}) {
  const sun = new T.DirectionalLight('#fff1e2', key);
  sun.position.copy(from);
  sun.target.position.copy(target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.4, bottom: -2, near: 0.5, far: 9 });
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 5;
  scene.add(sun, sun.target, new T.HemisphereLight('#c8d4ff', '#20202c', fill));
  const rim = (color, power, x, y, z) => {
    const l = new T.SpotLight(color, power, 8, 0.75, 0.8, 2);
    l.position.set(x, y, z);
    l.target.position.copy(target);
    scene.add(l, l.target);
  };
  rim(BLUE, 24, -2.1, 2.2, -1.5);
  rim(VIOLET, 24, 2.1, 2, -1.5);
}

/* ---------- laptop screen ---------- */

function codeScreen() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const g = canvas.getContext('2d');
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  const total = laptopCode.join('\n').length;
  const colour = (word) =>
    /^@/.test(word) ? '#a48bff' : /^"/.test(word) ? '#8fd6a8' : /^(class|return|new)$/.test(word) ? '#5b9bff' : /^[A-Z]/.test(word) ? '#f0c987' : '#dfe4f0';
  let last = -1;
  return {
    texture,
    draw(count, cursor) {
      const key = count * 2 + (cursor ? 1 : 0);
      if (key === last) return;
      last = key;
      g.fillStyle = '#10131c';
      g.fillRect(0, 0, 1024, 640);
      g.fillStyle = '#191e2b';
      g.fillRect(0, 0, 1024, 52);
      g.font = '500 24px "JetBrains Mono", monospace';
      g.fillStyle = '#a3aabb';
      g.fillText('PortfolioApi.java', 28, 35);
      g.font = '500 32px "JetBrains Mono", monospace';
      let left = count, x = 0, y = 0;
      laptopCode.forEach((line, i) => {
        const shown = line.slice(0, Math.max(0, left));
        if (left >= 0) {
          y = 106 + i * 46;
          x = 88;
          g.fillStyle = '#4b5468';
          g.fillText(String(i + 1).padStart(2), 26, y);
          for (const word of shown.match(/"[^"]*"?|@?\w+|\s+|[^\w\s]/g) ?? []) {
            g.fillStyle = colour(word);
            g.fillText(word, x, y);
            x += g.measureText(word).width;
          }
        }
        left -= line.length + 1;
      });
      if (cursor) { g.fillStyle = BLUE; g.fillRect(x + 3, y - 27, 15, 34); }
      texture.needsUpdate = true;
    },
    total,
  };
}

/* ---------- 1. the desk ---------- */

function deskSet(small) {
  const scene = new T.Scene();
  scene.background = new T.Color('#0f1115');
  scene.fog = new T.Fog('#0f1115', 5.5, 11);
  lights(scene);
  const matte = std('#1a1d25', 0.85), dark = std('#15171d', 0.55), metal = std('#3a3f4b', 0.35, { metalness: 0.8 });

  put(scene, new T.CircleGeometry(9, 64).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#1b1e27' }));
  put(scene, new T.CylinderGeometry(1.75, 1.75, 0.012, 96), std('#1f2330', 0.95), 0, 0.006, 0.25);
  put(scene, new T.TorusGeometry(1.62, 0.006, 8, 120).rotateX(Math.PI / 2), std(VIOLET, 0.8), 0, 0.013, 0.25);

  // back wall with a light strip, shelf and books
  put(scene, box(20, 4, 0.08, 0.06), std('#1b1e27', 0.95), 0, 2, -2.1);
  if (!small) put(scene, box(2.6, 0.018, 0.018, 0.009), glow(BLUE, 2.2), 0.2, 2.2, -2.0, false);
  const strip = new T.PointLight(BLUE, 5, 3.5, 2);
  strip.position.set(0.2, 2.05, -1.75);
  scene.add(strip);
  put(scene, box(1.25, 0.035, 0.24, 0.012), std('#5a4636', 0.7), 0.95, 1.62, -1.93);
  let x = 0.45;
  [['#5b9bff', 0.24], ['#d8dbe3', 0.21], ['#3b4256', 0.25], ['#a48bff', 0.22], ['#e0a458', 0.2]].forEach(([c, h], i) => {
    put(scene, box(0.038 + (i % 2) * 0.012, h, 0.16, 0.005), std(c, 0.8), x, 1.638 + h / 2, -1.92);
    x += 0.052;
  });
  const pot = new T.Group();
  pot.position.set(1.36, 1.638, -1.92);
  scene.add(pot);
  put(pot, new T.CylinderGeometry(0.06, 0.045, 0.1, 28), std('#c9ccd4', 0.6), 0, 0.05, 0);
  for (let i = 0; i < 11; i++) {
    const leaf = put(pot, new T.SphereGeometry(0.05, 14, 10).scale(0.35, 1.7, 0.12).translate(0, 0.085, 0), std(i % 2 ? '#3f7d5c' : '#2f6449', 0.7), 0, 0.09, 0);
    leaf.rotation.set(0.25 + (i % 3) * 0.22, i * 2.4, 0, 'YXZ');
  }

  // desk
  const desk = new T.Group();
  scene.add(desk);
  put(desk, box(1.42, 0.035, 0.7, 0.016), std('#6b5240', 0.75), 0.1, 0.735, 0.68);
  for (const sx of [-0.54, 0.74]) for (const sz of [0.38, 0.98]) put(desk, new T.CylinderGeometry(0.018, 0.014, 0.72, 16), metal, sx, 0.36, sz);
  put(desk, box(0.92, 0.004, 0.34, 0.002), std('#20242f', 0.95), 0.08, 0.755, 0.46);

  // laptop
  const screen = codeScreen();
  put(desk, box(0.36, 0.018, 0.25, 0.007), dark, 0, 0.764, 0.735);
  const lid = new T.Group();
  lid.position.set(0, 0.775, 0.862);
  lid.rotation.x = 0.26;
  desk.add(lid);
  put(lid, box(0.36, 0.236, 0.009, 0.004), dark, 0, 0.12, 0);
  const display = put(lid, new T.PlaneGeometry(0.344, 0.215), new T.MeshBasicMaterial({ map: screen.texture, toneMapped: false }), 0, 0.122, -0.0056, false);
  display.rotation.y = Math.PI;
  put(lid, box(0.052, 0.006, 0.002, 0.001), glow(BLUE, 1.4), 0.11, 0.2, 0.0052, false);
  const spill = new T.PointLight('#8db8ff', 0.55, 1.3, 2);
  spill.position.set(0, 0.95, 0.68);
  scene.add(spill);

  // mechanical keyboard with lit keys
  put(desk, box(0.36, 0.02, 0.125, 0.008), std('#22262f', 0.5), 0, 0.768, 0.45);
  const keys = new T.InstancedMesh(box(0.0205, 0.011, 0.0205, 0.003), new T.MeshStandardMaterial({ roughness: 0.6 }), 70);
  const m4 = new T.Matrix4(), c = new T.Color();
  for (let i = 0; i < 70; i++) {
    const col = i % 14, row = Math.floor(i / 14);
    keys.setMatrixAt(i, m4.makeTranslation((col - 6.5) * 0.0243, 0.783, 0.45 + (row - 2) * 0.0235));
    keys.setColorAt(i, c.set(BLUE).lerp(new T.Color(VIOLET), col / 13).multiplyScalar(0.55 + ((i * 7) % 5) * 0.09));
  }
  desk.add(keys);
  put(desk, new T.SphereGeometry(0.034, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.9, 0.95, 1.6), std('#2b303c', 0.5), -0.3, 0.757, 0.45);

  // chai, with steam
  const cup = new T.Group();
  cup.position.set(0.36, 0.753, 0.68);
  desk.add(cup);
  put(cup, new T.LatheGeometry([[0, 0], [0.03, 0], [0.036, 0.01], [0.042, 0.088], [0.038, 0.088], [0.034, 0.014], [0, 0.012]].map(([a, b]) => new T.Vector2(a, b)), 40), std('#e8e4dc', 0.45, { side: T.DoubleSide }));
  put(cup, new T.CircleGeometry(0.037, 32).rotateX(-Math.PI / 2), std('#b0703c', 0.35), 0, 0.076, 0);
  put(cup, new T.TorusGeometry(0.023, 0.006, 10, 24, Math.PI), std('#e8e4dc', 0.45), 0.039, 0.046, 0).rotation.z = -Math.PI / 2;
  const steamCanvas = document.createElement('canvas');
  steamCanvas.width = steamCanvas.height = 64;
  const sg = steamCanvas.getContext('2d');
  const grad = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,.5)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  sg.fillStyle = grad;
  sg.fillRect(0, 0, 64, 64);
  const steamMap = new T.CanvasTexture(steamCanvas);
  const steam = Array.from({ length: 6 }, (_, i) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: steamMap, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData.o = i / 6;
    cup.add(s);
    return s;
  });

  // headphones on a stand
  const stand = new T.Group();
  stand.position.set(0.66, 0.753, 0.8);
  stand.rotation.y = 0.2;
  desk.add(stand);
  put(stand, new T.CylinderGeometry(0.065, 0.07, 0.014, 32), metal, 0, 0.007, 0);
  put(stand, new T.CylinderGeometry(0.008, 0.008, 0.25, 14), metal, 0, 0.13, 0);
  put(stand, new T.TorusGeometry(0.083, 0.012, 14, 40, Math.PI), std('#2c313d', 0.6), 0, 0.185, 0);
  for (const s of [-1, 1]) {
    put(stand, new T.CylinderGeometry(0.043, 0.043, 0.034, 32).rotateZ(Math.PI / 2), std('#2c313d', 0.6), s * 0.083, 0.165, 0);
    put(stand, new T.TorusGeometry(0.031, 0.003, 8, 32).rotateY(Math.PI / 2), glow(VIOLET, 1.5), s * 0.101, 0.165, 0, false);
  }

  // chair
  const chair = new T.Group();
  scene.add(chair);
  put(chair, box(0.5, 0.075, 0.48, 0.035), matte, 0, 0.42, 0.02);
  const rest = put(chair, box(0.46, 0.58, 0.065, 0.032), std('#262b36', 0.85), 0, 0.82, -0.245);
  rest.rotation.x = -0.1;
  put(chair, box(0.07, 0.3, 0.03, 0.012), metal, 0, 0.5, -0.25);
  put(chair, new T.CylinderGeometry(0.026, 0.026, 0.32, 18), metal, 0, 0.24, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = put(chair, box(0.29, 0.026, 0.042, 0.012), metal, Math.cos(a) * 0.14, 0.085, -Math.sin(a) * 0.14);
    leg.rotation.y = a;
    put(chair, new T.SphereGeometry(0.03, 18, 14), dark, Math.cos(a) * 0.27, 0.032, -Math.sin(a) * 0.27);
  }

  const avatar = createAvatar('sit');
  scene.add(avatar.group);

  // the camera starts in front, circles behind the chair and flies into the screen
  const eye = new T.CatmullRomCurve3([V(1.15, 1.42, 3.0), V(2.4, 1.6, 1.9), V(2.3, 1.7, -0.1), V(1.05, 1.5, -0.75), V(0.5, 1.22, 0.05), V(0.12, 0.98, 0.42), V(0, 0.925, 0.6)], false, 'centripetal');
  const aim = new T.CatmullRomCurve3([V(0.02, 0.84, 0.1), V(0, 0.9, 0.15), V(0, 0.95, 0.3), V(0, 0.95, 0.6), V(0, 0.91, 0.84), V(0, 0.9, 0.86), V(0, 0.893, 0.885)], false, 'centripetal');

  return {
    scene,
    frame(cam, p, t, dt, pointer) {
      const k = smooth(0.04, 0.9, p);
      eye.getPoint(k, cam.position);
      cam.position.x += pointer.x * 0.12 * (1 - k);
      cam.position.y += pointer.y * -0.06 * (1 - k);
      cam.lookAt(aim.getPoint(k));
      const seen = 1 - smooth(0.05, 0.4, p);
      avatar.update(t, dt, { x: (0.45 + pointer.x * 0.5) * seen, y: 0.15 + (pointer.y * 0.5 - 0.1) * seen }, 1);
      const typed = (t * 11) % (screen.total + 40);
      screen.draw(p > 0.35 ? screen.total : Math.min(screen.total, Math.floor(typed)), Math.floor(t * 2) % 2 === 0);
      for (const s of steam) {
        const a = (t * 0.22 + s.userData.o) % 1;
        s.position.set(Math.sin(a * 5 + s.userData.o * 9) * 0.012, 0.09 + a * 0.17, 0);
        s.scale.setScalar(0.03 + a * 0.06);
        s.material.opacity = 0.32 * Math.sin(a * Math.PI);
      }
    },
  };
}

/* ---------- 2. the particle portrait ---------- */

function samplePoints(root, count) {
  root.updateMatrixWorld(true);
  const tris = [];
  let area = 0;
  const a = V(), b = V(), c = V(), n = V();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position, idx = o.geometry.index;
    const weight = o.parent.name === 'head' ? 0.12 : 1; // hair overlaps a lot, so use fewer points there
    const step = Math.max(1, Math.floor(idx.count / 3 / 4000)) * 3; // dense parts can be thinned
    for (let i = 0; i < idx.count; i += step) {
      a.fromBufferAttribute(p, idx.getX(i)).applyMatrix4(o.matrixWorld);
      b.fromBufferAttribute(p, idx.getX(i + 1)).applyMatrix4(o.matrixWorld);
      c.fromBufferAttribute(p, idx.getX(i + 2)).applyMatrix4(o.matrixWorld);
      area += (n.subVectors(b, a).cross(c.clone().sub(a)).length() * step * weight) / 3;
      tris.push([a.clone(), b.clone(), c.clone(), area]);
    }
  });
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = Math.random() * area;
    let lo = 0, hi = tris.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; tris[mid][3] < r ? (lo = mid + 1) : (hi = mid); }
    let u = Math.random(), v = Math.random();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const [p, q, s] = tris[lo];
    out.set([p.x + (q.x - p.x) * u + (s.x - p.x) * v, p.y + (q.y - p.y) * u + (s.y - p.y) * v, p.z + (q.z - p.z) * u + (s.z - p.z) * v], i * 3);
  }
  return out;
}

function portraitSet(small) {
  const scene = new T.Scene();
  scene.background = new T.Color('#0b1024');
  scene.fog = new T.Fog('#0b1024', 5, 12);
  lights(scene, { fill: 0.7 });

  const plane = new T.Plane(V(0, -1, 0), 0);
  const avatar = createAvatar('stand', [plane]);
  avatar.group.position.y = 0.14;
  avatar.update(0, 0, { x: 0, y: 0 });
  const wrap = new T.Group();
  wrap.add(avatar.group);
  scene.add(wrap);

  const N = small ? 14000 : 26000;
  const target = samplePoints(wrap, N);
  const start = new Float32Array(N * 3), rnd = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, r = 0.9 + Math.random() ** 0.6 * 3.2;
    start.set([Math.cos(a) * r, 0.2 + Math.random() * 2.4, Math.sin(a) * r], i * 3);
    rnd[i] = Math.random();
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(target, 3));
  geo.setAttribute('aStart', new T.BufferAttribute(start, 3));
  geo.setAttribute('aRnd', new T.BufferAttribute(rnd, 1));
  const uniforms = { uP: { value: 0 }, uT: { value: 0 }, uH: { value: 0 }, uSize: { value: 1 } };
  const cloud = new T.Points(geo, new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aStart; attribute float aRnd;
      uniform float uP, uT, uH, uSize; varying vec3 vC; varying float vA;
      void main() {
        float k = clamp(uP * 1.7 - aRnd * .7, 0., 1.); k = k * k * (3. - 2. * k);
        float s = (1. - k) * (2.2 + aRnd) + uT * .12 * (1. - k);
        vec3 from = aStart;
        from.xz = mat2(cos(s), -sin(s), sin(s), cos(s)) * from.xz;
        from.y += sin(uT * .6 + aRnd * 30.) * .08;
        vec3 p = mix(from, position, k);
        vec4 v = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * v;
        gl_PointSize = uSize * (.55 + aRnd * .8) / -v.z;
        vC = mix(vec3(.12, .38, 1.), vec3(.42, .25, 1.), smoothstep(.2, 1.9, p.y + (aRnd - .5)));
        float solid = 1. - smoothstep(uH - .02, uH + .03, position.y);
        vA = mix(.3 + .4 * k, 0., solid * k) + .9 * k * exp(-pow((position.y - uH) / .035, 2.));
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vC; varying float vA;
      void main() {
        float d = length(gl_PointCoord - .5);
        gl_FragColor = vec4(vC * 1.5, vA * smoothstep(.5, .05, d));
        #include <colorspace_fragment>
      }`,
  }));
  cloud.frustumCulled = false;
  scene.add(cloud);

  put(scene, new T.CylinderGeometry(0.52, 0.58, 0.11, 80), std('#1a2140', 0.5), 0, 0.055, 0);
  put(scene, new T.CylinderGeometry(0.49, 0.49, 0.03, 80), std('#262f58', 0.4), 0, 0.123, 0);
  put(scene, new T.TorusGeometry(0.505, 0.007, 8, 120).rotateX(Math.PI / 2), glow(BLUE, 2), 0, 0.122, 0, false);
  const floorRings = [1, 1.55, 2.25, 3.1].map((r, i) => put(scene, new T.RingGeometry(r, r + 0.008, 120, 1, 0, Math.PI * (i % 2 ? 1.55 : 1.8)).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: i % 2 ? '#4a3f94' : '#2f4f96' }), 0, 0.004, 0, false));
  put(scene, new T.CircleGeometry(12, 64).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#070b1c' }));
  const halo = put(scene, new T.TorusGeometry(0.4, 0.004, 8, 100).rotateX(Math.PI / 2), glow(VIOLET, 2.2), 0, 0, 0, false);

  return {
    scene,
    frame(cam, p, t, dt, pointer, wide) {
      const form = smooth(0, 0.36, p), solid = smooth(0.3, 0.62, p);
      const h = 0.1 + solid * 2.05;
      plane.constant = h;
      uniforms.uP.value = form;
      uniforms.uH.value = solid === 0 ? -1 : h;
      uniforms.uT.value = t;
      halo.position.y = h;
      halo.visible = solid > 0.01 && solid < 0.99;
      const turn = (0.5 - p) * 1.1 + pointer.x * 0.12;
      const r = wide ? 4.1 : 6;
      cam.position.set(Math.sin(turn) * r, 1.32 - pointer.y * 0.08, Math.cos(turn) * r);
      cam.lookAt(0, wide ? 0.98 : 0.95, 0);
      // cloud and body are sampled in one pose, so hold still until solid
      if (solid > 0.99) avatar.update(t, dt, { x: clamp(turn * 0.8 + pointer.x * 0.5, -0.8, 0.8), y: pointer.y * 0.4 });
      floorRings.forEach((f, i) => { f.rotation.y = t * 0.08 * (i % 2 ? 1 : -1); });
    },
    resize(h, ratio) { uniforms.uSize.value = h * ratio * 0.021; },
  };
}

/* ---------- 3. the server room ---------- */

function serverSet() {
  const scene = new T.Scene();
  scene.background = new T.Color('#0f1115');
  scene.fog = new T.Fog('#0f1115', 4.5, 10);
  lights(scene, { fill: 0.55 });
  put(scene, new T.CircleGeometry(12, 64).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#0f1218' }));

  const racks = [[-0.92, -1.5, 0.3], [1.12, -0.95, -0.34], [2.0, -1.9, -0.4], [0.12, -2.4, 0.05]];
  const led = new T.InstancedMesh(new T.BoxGeometry(0.014, 0.008, 0.004), new T.MeshBasicMaterial({ toneMapped: false }), racks.length * 11 * 7);
  const dummy = new T.Object3D(), palette = [BLUE, VIOLET, '#7fe0b0'].map((c) => new T.Color(c));
  const shell = std('#1c202a', 0.5, { metalness: 0.4 }), unit = std('#2a2f3c', 0.55, { metalness: 0.3 });
  let i = 0;
  for (const [x, z, turn] of racks) {
    const rack = new T.Group();
    rack.position.set(x, 0, z);
    rack.rotation.y = turn;
    scene.add(rack);
    put(rack, box(0.64, 1.95, 0.6, 0.02), shell, 0, 0.975, -0.02);
    for (let u = 0; u < 11; u++) {
      const y = 0.16 + u * 0.163;
      put(rack, box(0.55, 0.135, 0.03, 0.008), unit, 0, y, 0.285);
      for (let s = 0; s < 4; s++) put(rack, box(0.075, 0.09, 0.01, 0.003), shell, -0.215 + s * 0.088, y, 0.299, false);
      for (let l = 0; l < 7; l++) {
        dummy.position.set(0.13 + (l % 4) * 0.028, y + (l > 3 ? -0.02 : 0.02), 0.302).applyAxisAngle(V(0, 1, 0), turn).add(rack.position);
        dummy.rotation.y = turn;
        dummy.updateMatrix();
        led.setMatrixAt(i, dummy.matrix);
        led.setColorAt(i, palette[0]);
        i++;
      }
    }
  }
  led.frustumCulled = false;
  scene.add(led);

  const avatar = createAvatar('wave');
  scene.add(avatar.group);
  const c = new T.Color();
  let next = 0;
  return {
    scene,
    frame(cam, p, t, dt, pointer, wide) {
      cam.position.set(-0.45 + pointer.x * 0.15, 1.38 - pointer.y * 0.06, (wide ? 3.7 : 5.5) + (1 - p) * 0.9);
      cam.lookAt(0, wide ? 0.98 : 0.95, 0);
      avatar.update(t, dt, { x: -0.12 + pointer.x * 0.6, y: pointer.y * 0.4 - 0.05 });
      if (t > next) {
        next = t + 0.12;
        for (let n = 0; n < 60; n++) {
          const j = Math.floor(Math.random() * led.count);
          led.setColorAt(j, c.copy(palette[j % 11 === 0 ? 2 : j % 3 ? 0 : 1]).multiplyScalar(Math.random() > 0.4 ? 1 : 0.12));
        }
        led.instanceColor.needsUpdate = true;
      }
    },
  };
}

/* ---------- stage ---------- */

export function createStage(canvas) {
  const small = innerWidth < 860;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.localClippingEnabled = true;
  const cam = new T.PerspectiveCamera(32, 1, 0.02, 30);

  const pmrem = new T.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new T.RoomEnvironment(), 0.04).texture;
  const sets = { desk: deskSet(small), portrait: portraitSet(small), servers: serverSet() };
  for (const s of Object.values(sets)) {
    s.scene.environment = env;
    s.scene.environmentIntensity = 0.32;
    renderer.compile(s.scene, cam);
  }

  let w = 1, h = 1, wide = true, quality = 1;
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    wide = w >= 860;
    const ratio = Math.min(devicePixelRatio, small ? 1.5 : 1.75) * quality;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    sets.portrait.resize(h, ratio);
  }
  addEventListener('resize', resize);
  resize();

  // on slow machines, lower the resolution a step at a time until it runs smoothly
  let frames = 0, spent = 0, slowBefore = 0, settled = false;
  function adapt(dt) {
    if (settled) return;
    spent += dt;
    if (++frames < 50) return;
    const slow = spent / frames;
    if (slowBefore && slow > slowBefore * 0.92) {
      // the last step did not help, so the limit is elsewhere: go back to full sharpness
      quality = 1;
      settled = true;
      resize();
    } else if (slow > 0.024 && quality > 0.55) {
      slowBefore = slow;
      quality -= 0.15;
      resize();
    } else {
      slowBefore = 0;
    }
    frames = spent = 0;
  }

  return {
    // shift moves the subject off-centre so the text has room: 0 = centred, 1 = fully aside
    render(name, p, t, dt, pointer, shift) {
      adapt(dt);
      const s = sets[name];
      s.frame(cam, p, t, dt, pointer, wide);
      cam.fov = wide ? 32 : name === 'desk' ? 32 + 14 * shift : 34;
      if (wide) cam.setViewOffset(w, h, -w * 0.22 * shift, 0, w, h);
      else cam.setViewOffset(w, h, 0, -h * (name === 'portrait' ? -0.13 : (name === 'servers' ? 0.2 : 0.17) * shift), w, h);
      cam.updateProjectionMatrix();
      renderer.render(s.scene, cam);
    },
  };
}
