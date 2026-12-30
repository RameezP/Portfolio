// The avatar is sculpted in code: no model files. Units are metres.
// To change the look, start with LOOK below.
import * as T from './vendor/three.bundle.js';

const LOOK = {
  skin: '#b57d57',
  skinDeep: '#8f5a3c',
  lips: '#96584a',
  beard: null, // clean-shaven; set a colour such as '#1d1512' for a beard
  hair: ['#0c0a0a', '#1b1614', '#2b2320'],
  iris: '#3b2115',
  hoodie: '#343945',
  cuff: '#2a2e38',
  jeans: '#1d2436',
  shoe: '#e4e6ea',
};

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const bump = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2) / 2);
const linear = (hex) => { const c = new T.Color(hex); return [c.r, c.g, c.b]; };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- head ---------- */

const HEAD = 0.122; // half the head height, in metres
const EYE = { x: 0.3, y: -0.01, r: 0.172 };

// Maps a direction on the unit sphere to a point on the face.
function sculpt(d) {
  const down = -d.y;
  const front = smooth(0, 0.5, d.z);
  const back = smooth(0, 0.4, -d.z);
  let x = d.x * 0.8;
  let y = d.y * 1.06;
  let z = d.z * 0.92;

  x *= 1 + 0.03 * smooth(0, 0.6, d.y);
  x *= 1 + 0.03 * bump(down, 0, 0.6, 0, 0.14, 1) - 0.1 * smooth(0.62, 0.95, down);
  z *= 1 + 0.1 * back * smooth(-0.4, 0.2, d.y);
  z *= 1 - 0.38 * smooth(0.25, 0.9, down) * back;
  z += 0.17 * smooth(0.35, 0.9, down) * front;
  y -= 0.04 * smooth(0.7, 1, down) * front;

  const ax = Math.abs(x);
  let f = 0;
  f -= 0.13 * bump(ax, y, EYE.x, 0, 0.15, 0.095);
  f += 0.045 * bump(ax, y, 0.27, 0.17, 0.2, 0.055);
  f += 0.045 * bump(ax, y, 0.43, -0.2, 0.14, 0.13);
  // nose: a ridge that widens and rises towards the tip, then tucks under
  const n = clamp((0.12 - y) / 0.42);
  const ridge = (0.05 + 0.145 * n ** 1.4) * smooth(-0.41, -0.32, y) * (1 - smooth(0.05, 0.25, y));
  f += ridge * Math.exp(-((x / (0.055 + 0.035 * n)) ** 2) / 2);
  f += 0.075 * bump(ax, y, 0.095, -0.315, 0.045, 0.04);
  // mouth and chin
  f += 0.03 * bump(x, y, 0, -0.56, 0.24, 0.12);
  f += 0.045 * bump(x, y, 0, -0.53, 0.13, 0.026);
  f += 0.055 * bump(x, y, 0, -0.625, 0.12, 0.034);
  f -= 0.04 * bump(x, y, 0, -0.573, 0.17, 0.016);
  f -= 0.03 * bump(x, y, 0, -0.72, 0.13, 0.035);
  f += 0.05 * bump(x, y, 0, -0.9, 0.14, 0.09);
  z += f * front;
  return V(x, y, z);
}

// Point on the face at a given x and y, pushed out by `lift`.
function onFace(x, y, lift = 0) {
  const dx = x / 0.8, dy = y / 1.06;
  const p = sculpt(V(dx, dy, Math.sqrt(Math.max(0.02, 1 - dx * dx - dy * dy))));
  return V(x, y, p.z + lift);
}

function beardMask(p, d) {
  const ax = Math.abs(p.x);
  const line = [[0.2, -0.72], [0.27, -0.56], [0.36, -0.47], [0.52, -0.36], [0.64, -0.2], [0.72, 0.1], [0.9, 0.2]];
  let top = -0.74;
  for (let i = 1; i < line.length; i++) {
    const [a, ya] = line[i - 1], [b, yb] = line[i];
    if (ax >= a && ax <= b) top = ya + ((yb - ya) * (ax - a)) / (b - a);
  }
  if (ax > 0.9) top = 0.2;
  let m = smooth(0.03, -0.05, p.y - top) * smooth(-0.22, -0.08, p.z);
  const moustache = smooth(-0.385, -0.425, p.y + 0.28 * ax) * smooth(-0.535, -0.51, p.y + 0.1 * ax) * smooth(0.31, 0.24, ax);
  const sides = bump(ax, p.y, 0.255, -0.58, 0.035, 0.12);
  m = Math.max(m, d.z > 0 ? moustache : 0, d.z > 0 ? sides : 0);
  m = Math.max(m, d.z > 0 ? 0.65 * bump(p.x, p.y, 0, -0.71, 0.06, 0.03) : 0);
  return m * (1 - 0.75 * smooth(0.93, 1, -d.y));
}

function headGeometry() {
  const geo = new T.SphereGeometry(1, 230, 160);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const skin = linear(LOOK.skin), deep = linear(LOOK.skinDeep), lips = linear(LOOK.lips), beard = linear(LOOK.beard ?? LOOK.skin);
  const rnd = random(4);
  const d = V();
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i).normalize();
    const p = sculpt(d);
    const ax = Math.abs(p.x);
    let c = mix3(skin, deep, 0.35 * bump(ax, p.y, EYE.x, 0, 0.16, 0.1) + 0.3 * smooth(-0.3, -1, p.y));
    if (d.z > 0) {
      c = mix3(c, lips, 0.35 * bump(ax, p.y, 0.42, -0.25, 0.13, 0.11) * 0.5);
      c = mix3(c, lips, 0.85 * smooth(0.2, 0.15, ax) * smooth(-0.68, -0.655, p.y) * smooth(-0.495, -0.52, p.y));
      c = mix3(c, linear('#4a2620'), 0.8 * bump(p.x, p.y, 0, -0.573, 0.12, 0.009));
    }
    const m = LOOK.beard ? beardMask(p, d) : 0;
    c = mix3(c, beard, m * (0.82 + 0.14 * rnd()));
    col.set(c, i * 3);
    p.addScaledVector(d, m * (0.016 + 0.008 * rnd()));
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

/* ---------- hair ---------- */

// Lowest height that hair covers, by angle around the head (0 = front, PI = back).
function hairline(angle) {
  const k = [[0, 0.7], [0.25, 0.64], [0.6, 0.55], [0.95, 0.4], [1.2, 0.12], [1.62, 0.2], [2.0, -0.25], [2.5, -0.6], [Math.PI, -0.68]];
  const a = Math.abs(angle);
  for (let i = 1; i < k.length; i++) {
    if (a <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * smooth(k[i - 1][0], k[i][0], a);
  }
  return k.at(-1)[1];
}

function hairGeometry() {
  const rnd = random(11);
  const positions = [], colors = [], index = [];
  const shades = LOOK.hair.map(linear);
  const whorl = V(0, 0.86, -0.5).normalize();
  const SEG = 10, SIDES = 5;

  const scalp = (d, h) => sculpt(d).multiplyScalar(1 + h);

  function lock(root, { length, lift, width, tip, peak = 0.5, base = 0.035 }) {
    const half = root.x < 0 ? -1 : 1;
    const d = root.clone();
    const pts = [];
    const phase = 2.2 + rnd() * 1.4, wave = 0.028;
    const jitter = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.45);
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG;
      pts.push(scalp(d, base + lift * Math.sin(Math.PI * (0.12 + 0.76 * t) ** (Math.log(0.5) / Math.log(peak))) + tip * t ** 3 + wave * Math.sin(t * 8 + phase) * t));
      const flow = d.clone().sub(whorl).normalize();
      const frontal = smooth(-0.25, 0.45, d.z) * smooth(-0.05, 0.4, d.y);
      // middle part: hair leaves the centre line sideways, then falls past the temples
      const aside = smooth(0.75, 0.3, Math.abs(d.x));
      flow.multiplyScalar(1 - 0.75 * frontal);
      flow.x += half * frontal * (0.5 + 1.1 * aside);
      flow.z += 0.35 * frontal * aside;
      flow.y -= 1.1 * frontal * (1 - aside) + 0.55 * (1 - frontal) * smooth(0.6, 0, d.y);
      flow.add(jitter);
      flow.addScaledVector(d, -flow.dot(d)).normalize();
      d.addScaledVector(flow, length / SEG).normalize();
    }
    const shade = mix3(shades[0], shades[rnd() > 0.7 ? 2 : 1], rnd());
    const start = positions.length / 3;
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG;
      const tan = pts[Math.min(SEG, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
      const out = pts[i].clone().normalize();
      const side = tan.clone().cross(out).normalize();
      out.crossVectors(side, tan).normalize();
      const taper = Math.min(1, 0.5 + t * 1.6) * (1 - t ** 3.2) * (1 - 0.35 * t) + 0.015;
      for (let s = 0; s < SIDES; s++) {
        const a = (s / SIDES) * Math.PI * 2;
        const p = pts[i].clone()
          .addScaledVector(side, Math.cos(a) * width * taper)
          .addScaledVector(out, Math.sin(a) * width * 0.42 * taper);
        positions.push(p.x, p.y, p.z);
        colors.push(...mix3(shade, shades[2], 0.35 * t));
      }
    }
    for (let i = 0; i < SEG; i++) for (let s = 0; s < SIDES; s++) {
      const a = start + i * SIDES + s, b = start + i * SIDES + ((s + 1) % SIDES);
      index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
    }
  }

  const golden = Math.PI * (3 - Math.sqrt(5));
  const N = 1000;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 1.72;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const d = V(Math.cos(i * golden) * r, y, Math.sin(i * golden) * r);
    const angle = Math.atan2(d.x, d.z);
    if (d.y * 1.06 < hairline(angle) + 0.05) continue;
    const a = Math.abs(angle);
    const top = smooth(0.35, 0.8, d.y);
    const isBack = smooth(1.8, 2.5, a);
    lock(d, {
      length: (0.3 + 0.56 * smooth(-0.3, 0.85, d.y) + 0.12 * isBack + 0.16 * rnd()) * (1 - 0.32 * smooth(0.45, 0.75, Math.abs(d.x)) * (1 - isBack)),
      lift: 0.07 + 0.19 * top + 0.06 * isBack + 0.09 * rnd(),
      width: 0.055 + 0.04 * rnd(),
      tip: 0.02 + 0.09 * rnd(),
    });
  }
  // the curtains: three layers each side, from the part over the forehead to the cheekbone
  for (const half of [-1, 1]) for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 20; i++) {
    const u = i / 19;
    const angle = half * (0.03 + 0.75 * u + 0.05 * rnd());
    const y = 0.71 + 0.07 * layer + 0.04 * rnd();
    const r = Math.sqrt(1 - y * y);
    lock(V(Math.sin(angle) * r, y, Math.cos(angle) * r), {
      length: 0.98 - 0.34 * u + 0.2 * rnd(),
      lift: 0.2 + 0.08 * layer + 0.08 * rnd(),
      width: 0.05 + 0.03 * rnd(),
      tip: 0.08 + 0.16 * rnd(),
      peak: 0.42,
    });
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

// Thin under-layer so no skin shows between the locks.
function scalpGeometry() {
  const geo = new T.SphereGeometry(1, 120, 90);
  const pos = geo.attributes.position;
  const d = V();
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i).normalize();
    const over = d.y * 1.06 - hairline(Math.atan2(d.x, d.z));
    const p = sculpt(d).multiplyScalar(0.93 + 0.115 * smooth(-0.04, 0.1, over));
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/* ---------- cloth and limbs ---------- */

// Skin a set of cross-sections. Each ring: centre, two axes, two radii, squareness.
function loft(rings, sides = 44) {
  const pos = [], idx = [];
  for (const { c, u, v, a, b, n = 2 } of rings) for (let s = 0; s < sides; s++) {
    const t = (s / sides) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
    const p = c.clone()
      .addScaledVector(u, a * Math.sign(cs) * Math.abs(cs) ** (2 / n))
      .addScaledVector(v, b * Math.sign(sn) * Math.abs(sn) ** (2 / n));
    pos.push(p.x, p.y, p.z);
  }
  for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < sides; s++) {
    const a = i * sides + s, b = i * sides + ((s + 1) % sides);
    idx.push(a, b, a + sides, b, b + sides, a + sides);
  }
  for (const end of [0, rings.length - 1]) {
    const c = pos.length / 3;
    pos.push(rings[end].c.x, rings[end].c.y, rings[end].c.z);
    for (let s = 0; s < sides; s++) {
      const a = end * sides + s, b = end * sides + ((s + 1) % sides);
      end ? idx.push(c, a, b) : idx.push(c, b, a);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

const spline = (keys, t) => {
  const x = t * (keys.length - 1), i = Math.min(keys.length - 2, Math.floor(x)), f = x - i;
  const at = (k) => keys[clamp(k, 0, keys.length - 1)];
  return keys[0].map((_, j) => {
    const a = at(i - 1)[j], b = at(i)[j], c = at(i + 1)[j], d = at(i + 2)[j];
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  });
};

// A soft tube through points. `folds` adds cloth creases.
function limb(points, radii, { folds = 0, seg = 46, seed = 0 } = {}) {
  const curve = new T.CatmullRomCurve3(points, false, 'centripetal');
  const frames = curve.computeFrenetFrames(seg);
  const rings = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const [r] = spline(radii.map((q) => [q]), t);
    const crease = 1 + folds * (Math.sin(t * 34 + seed) * 0.6 + Math.sin(t * 71 + seed * 3) * 0.4) * (0.35 + bump(t, 0, 0.5, 0, 0.13, 1) + smooth(0.75, 1, t));
    rings.push({ c: curve.getPointAt(t), u: frames.normals[i], v: frames.binormals[i], a: r * crease, b: r * crease });
  }
  return loft(rings, 26);
}

function torsoGeometry(y0) {
  const keys = [ // height, half width, half depth, forward offset
    [0.85, 0.165, 0.118, 0], [0.885, 0.186, 0.134, 0.004], [0.96, 0.196, 0.142, 0.006], [1.1, 0.197, 0.137, 0.004],
    [1.24, 0.212, 0.137, 0.002], [1.34, 0.222, 0.13, -0.004], [1.405, 0.2, 0.112, -0.01], [1.45, 0.135, 0.092, -0.012], [1.485, 0.085, 0.082, -0.008],
  ];
  const rings = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const [y, a, b, z] = spline(keys, t);
    const crease = 1 + 0.012 * Math.sin(t * 40) * smooth(0.5, 0.1, t);
    rings.push({ c: V(0, y + y0, z), u: V(1), v: V(0, 0, -1), a: a * crease, b: b * crease, n: 2.35 });
  }
  return loft(rings, 64);
}

const basis = (dir, back) => {
  const z = dir.clone().normalize();
  const x = back.clone().cross(z).normalize();
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, z.clone().cross(x), z));
};

/* ---------- the person ---------- */

let shared; // heavy geometry is built once and reused in every scene
const parts = () => (shared ??= { head: headGeometry(), hair: hairGeometry(), scalp: scalpGeometry() });

export function createAvatar(pose, clippingPlanes = []) {
  const mat = (color, roughness, extra = {}) => new T.MeshStandardMaterial({ color, roughness, clippingPlanes, clipShadows: true, ...extra });
  const m = {
    face: mat('#ffffff', 0.72, { vertexColors: true }),
    skin: mat(LOOK.skin, 0.55),
    hair: mat('#ffffff', 0.58, { vertexColors: true, side: T.DoubleSide }),
    scalp: mat(LOOK.hair[0], 0.8),
    brow: mat(LOOK.hair[1], 0.8),
    eye: mat('#ddd6d0', 0.22),
    iris: mat(LOOK.iris, 0.15),
    dark: mat('#050404', 0.15),
    glint: new T.MeshBasicMaterial({ color: '#ffffff', clippingPlanes }),
    hoodie: mat(LOOK.hoodie, 0.92),
    cuff: mat(LOOK.cuff, 0.95),
    jeans: mat(LOOK.jeans, 0.85),
    shoe: mat(LOOK.shoe, 0.6),
    sole: mat('#f4f5f7', 0.7),
    accent: mat('#5b9bff', 0.5),
  };
  const group = new T.Group();
  const add = (geo, material, parent = group) => {
    const mesh = new T.Mesh(geo, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const sit = pose === 'sit';
  const drop = sit ? -0.4 : 0;

  /* head */
  const neck = new T.Group();
  neck.position.set(0, 1.5 + drop, -0.012);
  group.add(neck);
  const head = new T.Group();
  head.position.set(0, 0.135, 0.022);
  head.scale.setScalar(HEAD);
  head.name = 'head';
  neck.add(head);
  const { head: headGeo, hair: hairGeo, scalp: scalpGeo } = parts();
  add(headGeo, m.face, head);
  add(scalpGeo, m.scalp, head);
  add(hairGeo, m.hair, head).castShadow = false; // the scalp layer casts the shadow

  const lids = [];
  for (const side of [-1, 1]) {
    const eye = new T.Group();
    eye.position.copy(onFace(side * EYE.x, EYE.y, -EYE.r * 0.78));
    eye.rotation.y = side * 0.1;
    head.add(eye);
    const ball = new T.Group();
    eye.add(ball);
    add(new T.SphereGeometry(EYE.r, 32, 24), m.eye, ball);
    const cap = (r, angle, material) => { const c = add(new T.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, angle), material, ball); c.rotation.x = Math.PI / 2; c.castShadow = false; return c; };
    cap(EYE.r * 1.012, 0.47, m.dark);
    cap(EYE.r * 1.02, 0.43, m.iris);
    cap(EYE.r * 1.028, 0.2, m.dark);
    const glint = add(new T.SphereGeometry(0.014, 10, 8), m.glint, ball);
    glint.position.set(-0.03, 0.035, EYE.r * 1.02);
    glint.castShadow = false;

    const lid = (r, upper, material, thin) => {
      const pivot = new T.Group();
      eye.add(pivot);
      const g = thin
        ? new T.TorusGeometry(r, thin, 8, 40, Math.PI).rotateX(Math.PI / 2)
        : new T.SphereGeometry(r, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, upper ? 1 : -1, 1);
      const mesh = add(g, material, pivot);
      if (!thin && !upper) mesh.material.side = T.DoubleSide;
      return pivot;
    };
    const upper = lid(EYE.r * 1.1, true, m.skin);
    const lash = lid(EYE.r * 1.1, true, m.dark, 0.011);
    const lower = lid(EYE.r * 1.08, false, m.skin);
    lower.rotation.x = 0.4;
    lids.push({ upper, lash, ball });

    const brow = [[0.1, 0.165], [0.22, 0.215], [0.36, 0.225], [0.5, 0.15]].map(([x, y]) => onFace(side * x, y, 0.018));
    const browMesh = limb(brow, [0.03, 0.036, 0.03, 0.006], { seg: 24 });
    add(browMesh, m.brow, head);

    const ear = new T.Group();
    ear.position.set(side * 0.8, -0.1, -0.06);
    ear.rotation.set(0.12, side * 0.35, side * -0.1);
    head.add(ear);
    add(new T.SphereGeometry(0.17, 24, 20).scale(0.35, 1.15, 0.7), m.skin, ear);
    add(new T.TorusGeometry(0.135, 0.034, 10, 30).scale(0.75, 1.2, 1).rotateY(Math.PI / 2), m.skin, ear).position.x = side * 0.04;
  }

  add(limb([V(0, 1.42 + drop, -0.012), V(0, 1.5 + drop, -0.008), V(0, 1.6 + drop, 0.004)], [0.068, 0.057, 0.06], { seg: 16 }), m.skin);

  /* hoodie */
  const torso = new T.Group();
  group.add(torso);
  add(torsoGeometry(drop), m.hoodie, torso);
  const collar = add(new T.TorusGeometry(0.088, 0.03, 16, 48).scale(1.08, 1, 1.25), m.hoodie, torso);
  collar.position.set(0, 1.478 + drop, -0.012);
  collar.rotation.x = Math.PI / 2 + 0.3;
  const hood = add(new T.SphereGeometry(0.115, 32, 24).scale(1.12, 0.78, 0.6), m.hoodie, torso);
  hood.position.set(0, 1.43 + drop, -0.105);
  hood.rotation.x = 0.35;
  for (const side of [-1, 1]) {
    add(limb([V(side * 0.045, 1.44 + drop, 0.095), V(side * 0.05, 1.39 + drop, 0.122), V(side * 0.052, 1.29 + drop, 0.14)], [0.0042, 0.0042, 0.0042], { seg: 14 }), m.sole, torso);
    add(new T.CapsuleGeometry(0.0055, 0.016, 6, 10), m.accent, torso).position.set(side * 0.052, 1.28 + drop, 0.141);
  }
  if (!sit) {
    const pocket = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      pocket.push({ c: V(0, 0.915 + 0.15 * t, 0.075), u: V(1), v: V(0, 0, -1), a: 0.128 - 0.045 * smooth(0.35, 1, t), b: 0.082 - 0.006 * t, n: 3 });
    }
    add(loft(pocket, 48), m.hoodie, torso);
  }
  add(loft([0.838, 0.845, 0.875, 0.882].map((y, i) => ({ c: V(0, y + drop, 0.002), u: V(1), v: V(0, 0, -1), a: i % 3 ? 0.178 : 0.168, b: i % 3 ? 0.128 : 0.12, n: 2.35 }))), m.cuff, torso);

  /* arms */
  const fingers = [];
  function hand(parent, at, dir, back, kind, side) {
    const g = new T.Group();
    g.position.copy(at);
    g.quaternion.copy(basis(dir, back));
    parent.add(g);
    add(limb([V(0, 0, -0.03), V(0, 0.002, 0.03), V(0, 0, 0.085)], [0.024, 0.033, 0.026], { seg: 18 }).scale(1.12, 0.55, 1), m.skin, g);
    const curl = { type: 0.8, hang: 0.45, wave: 0.08 }[kind];
    for (let f = 0; f < 4; f++) {
      const root = new T.Group();
      const spread = (f - 1.5) * (kind === 'wave' ? 0.15 : 0.05);
      root.position.set((f - 1.5) * 0.0185, 0.001, 0.078);
      root.rotation.y = spread;
      g.add(root);
      const len = [0.062, 0.073, 0.069, 0.054][f];
      const p = [V(0, 0, -0.01), V(0, kind === 'type' ? 0.008 : 0, len * 0.4), V(0, -len * 0.42 * curl, len * 0.76), V(0, -len * 0.95 * curl, len * (1 - curl * 0.12))];
      add(limb(p, [0.0095, 0.0092, 0.0085, 0.0058], { seg: 16 }), m.skin, root);
      fingers.push({ root, phase: f * 1.7 + side * 2 });
    }
    // the thumb sits on the inner side, whichever way the hand is turned
    const inner = Math.sign(V(-side).applyQuaternion(g.quaternion.clone().invert()).x) || 1;
    const t = kind === 'hang' ? Math.sign(V(0, 0, 1).applyQuaternion(g.quaternion.clone().invert()).x) || 1 : inner;
    add(limb([V(t * 0.02, -0.002, 0.012), V(t * 0.045, -0.008, 0.045), V(t * 0.048, -0.014, 0.082)], [0.014, 0.0115, 0.008], { seg: 14 }), m.skin, g);
    return g;
  }

  let waver;
  for (const side of [-1, 1]) {
    const waving = pose === 'wave' && side === 1;
    const kind = sit ? 'type' : waving ? 'wave' : 'hang';
    const shoulder = V(side * 0.165, 1.392 + drop, -0.012);
    const elbow = sit ? V(side * 0.285, 0.765, 0.09) : waving ? V(0.345, 1.2, 0.05) : V(side * 0.272, 1.125, -0.035);
    const wrist = sit ? V(side * 0.095, 0.793, 0.345) : waving ? V(0.405, 1.425, 0.15) : V(side * 0.268, 0.875, 0.045);
    const lower = new T.Group();
    lower.position.copy(elbow);
    group.add(lower);
    const reach = wrist.clone().sub(elbow);
    const dir = reach.clone().normalize();
    add(limb([V(side * 0.1, 1.375 + drop, -0.012), shoulder, shoulder.clone().lerp(elbow, 0.45).add(V(side * 0.024)), elbow, elbow.clone().addScaledVector(dir, 0.03)], [0.045, 0.074, 0.07, 0.058, 0.04], { folds: 0.026, seed: side }), m.hoodie);
    add(limb([dir.clone().multiplyScalar(-0.035), dir.clone().multiplyScalar(0.02), reach.clone().multiplyScalar(0.55), reach.clone().multiplyScalar(0.94)], [0.036, 0.058, 0.054, 0.043], { folds: 0.026, seed: 2 + side }), m.hoodie, lower);
    add(limb([reach.clone().multiplyScalar(0.88), reach.clone().multiplyScalar(0.94), reach.clone().multiplyScalar(1.03)], [0.037, 0.0385, 0.035], { seg: 12 }), m.cuff, lower);
    const handDir = sit ? V(side * -0.12, -0.05, 1) : waving ? V(0.05, 1, 0.05) : V(side * -0.05, -1, 0.12);
    const back = sit ? V(side * 0.15, 1, 0) : waving ? V(0, 0, -1) : V(side, 0, 0.25);
    hand(lower, reach.clone().addScaledVector(handDir.clone().normalize(), 0.03), handDir, back, kind, side);
    if (waving) waver = lower;
  }

  /* legs and shoes */
  for (const side of [-1, 1]) {
    const hip = sit ? V(side * 0.09, 0.535, -0.02) : V(side * 0.088, 0.9, 0);
    const knee = sit ? V(side * 0.135, 0.545, 0.4) : V(side * 0.1, 0.5, 0.014);
    const ankle = sit ? V(side * 0.13, 0.1, 0.375 + side * 0.05) : V(side * 0.112, 0.085, -0.012);
    const mid = hip.clone().lerp(knee, 0.5).add(V(side * 0.01, sit ? 0.012 : 0, 0));
    const shin = knee.clone().lerp(ankle, 0.5);
    add(limb([hip, mid, knee.clone().lerp(hip, sit ? 0.12 : 0), ...(sit ? [knee.clone().add(V(0, -0.07, 0.03))] : []), shin, ankle], sit ? [0.092, 0.087, 0.074, 0.069, 0.062, 0.056] : [0.098, 0.088, 0.071, 0.064, 0.058], { folds: 0.018, seed: side, seg: 60 }), m.jeans);

    const shoe = new T.Group();
    shoe.position.set(ankle.x, 0, ankle.z);
    shoe.rotation.y = side * 0.14;
    group.add(shoe);
    const ring = (z, y0, y1, w, n = 2.6) => ({ c: V(0, (y0 + y1) / 2, z), u: V(1), v: V(0, 1), a: w, b: (y1 - y0) / 2, n });
    const body = [[-0.075, 0.025, 0.05, 0.02], [-0.07, 0.022, 0.09, 0.036], [-0.045, 0.02, 0.112, 0.041], [0, 0.02, 0.115, 0.043], [0.05, 0.02, 0.096, 0.045], [0.1, 0.02, 0.075, 0.049], [0.15, 0.02, 0.062, 0.047], [0.18, 0.022, 0.05, 0.034], [0.19, 0.026, 0.038, 0.014]];
    add(loft(Array.from({ length: 31 }, (_, i) => { const [z, a, b, w] = spline(body, i / 30); return ring(z, a, b, w); }), 32), m.shoe, shoe);
    const sole = [[-0.082, 0.02], [-0.076, 0.038], [-0.03, 0.044], [0.04, 0.046], [0.11, 0.053], [0.165, 0.048], [0.195, 0.028], [0.2, 0.01]];
    add(loft(Array.from({ length: 31 }, (_, i) => { const [z, w] = spline(sole, i / 30); return ring(z, 0.001, 0.029, Math.max(0.004, w), 5); }), 32), m.sole, shoe);
    for (let i = 0; i < 3; i++) add(new T.CapsuleGeometry(0.0035, 0.034, 4, 8).rotateZ(Math.PI / 2), m.cuff, shoe).position.set(0, 0.099 - i * 0.0085, 0.046 + i * 0.021);
  }

  let nextBlink = 2, blink = 1;
  const look = { x: 0, y: 0 };
  return {
    group,
    // t: seconds, dt: frame time, target: where to look (-1..1), typing: 0..1
    update(t, dt, target, typing = 0) {
      const k = 1 - Math.exp(-dt * 5);
      look.x += (target.x - look.x) * k;
      look.y += (target.y - look.y) * k;
      neck.rotation.set(look.y * 0.28 + Math.sin(t * 0.9) * 0.012, look.x * 0.6, Math.sin(t * 0.6) * 0.015);
      torso.scale.z = 1 + Math.sin(t * 1.7) * 0.008;
      if (t > nextBlink) { blink = 0; nextBlink = t + 2.2 + Math.random() * 3; }
      blink = Math.min(1, blink + dt * 6);
      const open = Math.abs(blink * 2 - 1);
      for (const { upper, lash, ball } of lids) {
        upper.rotation.x = lash.rotation.x = T.MathUtils.lerp(0.36, -0.34 + look.y * 0.12, open);
        ball.rotation.set(look.y * 0.18, look.x * 0.32, 0);
      }
      for (const f of fingers) f.root.rotation.x = typing * Math.max(0, Math.sin(t * 9 + f.phase * 2.3) * Math.sin(t * 2.1 + f.phase)) * -0.4;
      if (waver) waver.rotation.z = 0.05 + Math.sin(t * 4.2) * 0.2 * smooth(-0.5, 0.4, Math.sin(t * 0.8));
    },
  };
}
