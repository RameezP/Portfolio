// The avatar: a clay-toy figure built in code, no model files.
// To change the look, start with LOOK below.
import * as T from './vendor/three.bundle.js';
import { V, clamp, smooth, clay, loft, spline, tube, strip, ball } from './kit.js';

const LOOK = {
  skin: '#d79a6e',
  blush: '#cf7f5c',
  hair: '#2a2222',
  hairLight: '#352b2a',
  eye: '#2b1a15',
  mouth: '#7c3a2e',
  hoodie: '#474b57',
  cuff: '#3b3f4a',
  trousers: '#2c3040',
  shoe: '#ffffff',
  accent: '#ff8c1a',
};

const R = { x: 0.272, y: 0.242, z: 0.25 }; // half sizes of the head
const bump = (v, c, s) => Math.exp(-(((v - c) / s) ** 2) / 2);

function skull(d) {
  const cheeks = 1 + 0.045 * bump(d.y, -0.3, 0.35);
  return V(d.x * R.x * cheeks, d.y * R.y, d.z * R.z * (1 + 0.02 * bump(d.y, -0.3, 0.4)));
}
const onFace = (x, y, lift = 0) => {
  const dy = y / R.y, cheeks = 1 + 0.045 * bump(dy, -0.3, 0.35), dx = x / (R.x * cheeks);
  return V(x, y, R.z * Math.sqrt(Math.max(0.01, 1 - dx * dx - dy * dy)) + lift);
};
// a direction from the middle of the head: around (0 = front) and up, in degrees
const dir = (around, up) => {
  const a = T.MathUtils.degToRad(around), u = T.MathUtils.degToRad(up);
  return V(Math.sin(a) * Math.cos(u), Math.sin(u), Math.cos(a) * Math.cos(u));
};

function sphereFrom(shape) {
  const geo = new T.SphereGeometry(1, 96, 72), pos = geo.attributes.position, d = V();
  for (let i = 0; i < pos.count; i++) {
    const p = shape(d.fromBufferAttribute(pos, i).normalize());
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// How low the hair comes, by angle around the head (0 = front, 180 = back).
function hairline(deg) {
  const k = [[0, 0.8], [30, 0.66], [55, 0.4], [72, 0.02], [88, -0.02], [104, -0.36], [135, -0.62], [180, -0.68]];
  for (let i = 1; i < k.length; i++) if (deg <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * smooth(k[i - 1][0], k[i][0], deg);
  return -0.68;
}

function hairPieces() {
  const cap = sphereFrom((d) => {
    const deg = T.MathUtils.radToDeg(Math.abs(Math.atan2(d.x, d.z)));
    const over = smooth(-0.05, 0.13, d.y - hairline(deg));
    const part = 0.022 * Math.exp(-((d.x / 0.05) ** 2)) * smooth(0, 0.5, d.z + 0.25) * smooth(0.4, 0.8, d.y);
    return skull(d).multiplyScalar(0.9 + 0.225 * over - part);
  });
  const lock = (path, wide, thick, lift) => strip(
    path.map(([a, u, h = 0]) => skull(dir(a, u)).multiplyScalar(1 + lift + h)),
    (t) => wide * Math.min(1, 0.55 + t * 1.9) * Math.sqrt(Math.max(0, 1 - t ** 2.6)),
    (t) => thick * Math.min(1, 0.6 + t * 1.5) * Math.sqrt(Math.max(0, 1 - t ** 2.2)),
    (p) => V(p.x / R.x ** 2, p.y / R.y ** 2, p.z / R.z ** 2).normalize(),
  );
  const locks = [];
  for (const s of [-1, 1]) {
    const go = (list) => list.map(([a, u, h]) => [a * s, u, h]);
    // the two curtains that fall from the middle part
    locks.push(lock(go([[9, 74], [20, 57, 0.05], [38, 40, 0.07], [55, 20, 0.06], [66, -3, 0.03], [70, -22, 0.01]]), 0.066, 0.036, 0.1));
    locks.push(lock(go([[34, 80], [48, 60, 0.05], [62, 38, 0.06], [74, 14, 0.05], [82, -8, 0.02]]), 0.075, 0.036, 0.1));
    locks.push(lock(go([[5, 66], [16, 51, 0.05], [31, 35, 0.06], [46, 20, 0.05], [57, 4, 0.02]]), 0.036, 0.026, 0.1));
    // sides and nape
    locks.push(lock(go([[84, 48], [95, 22, 0.03], [104, -4, 0.02], [109, -27]]), 0.075, 0.03, 0.09));
    locks.push(lock(go([[118, 38], [126, 8, 0.02], [131, -20, 0.02], [135, -42]]), 0.085, 0.03, 0.09));
    locks.push(lock(go([[158, 34], [160, 4, 0.02], [161, -24, 0.02], [163, -46]]), 0.085, 0.03, 0.09));
  }
  return { cap, locks };
}

let shared; // heavy geometry is built once and reused in every scene
const parts = () => (shared ??= { head: sphereFrom(skull), ...hairPieces() });

// planes: clipping planes for the body. override: one material for everything (the hologram).
export function createAvatar(pose, { planes = [], override = null } = {}) {
  const mat = (color, roughness = 0.62) => override ?? clay(color, roughness, { clippingPlanes: planes, clipShadows: true });
  const m = {
    skin: mat(LOOK.skin, 0.58), blush: mat(LOOK.blush, 0.8), hair: mat(LOOK.hair, 0.64), hairLight: mat(LOOK.hairLight, 0.64),
    white: mat('#ffffff', 0.35), eye: mat(LOOK.eye, 0.2), mouth: mat(LOOK.mouth), hoodie: mat(LOOK.hoodie, 0.75), cuff: mat(LOOK.cuff, 0.8),
    trousers: mat(LOOK.trousers, 0.75), shoe: mat(LOOK.shoe, 0.5), accent: mat(LOOK.accent, 0.5),
  };
  const group = new T.Group();
  const add = (geo, material, parent = group, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = !override;
    parent.add(mesh);
    return mesh;
  };
  const sit = pose === 'sit';

  /* head */
  const neck = new T.Group();
  neck.position.set(0, 0.965, 0);
  group.add(neck);
  const head = new T.Group();
  head.position.set(0, 0.225, 0.012);
  neck.add(head);
  const { head: headGeo, cap, locks } = parts();
  add(headGeo, m.skin, head);
  add(cap, m.hair, head);
  locks.forEach((g, i) => add(g, i % 6 === 2 ? m.hairLight : m.hair, head));

  const eyes = [];
  for (const s of [-1, 1]) {
    const eye = new T.Group();
    eye.position.copy(onFace(s * 0.098, -0.018, -0.004));
    eye.rotation.set(0.06, s * 0.36, 0);
    head.add(eye);
    add(ball(1, 0.043, 0.05, 0.012), m.white, eye);
    const iris = new T.Group();
    eye.add(iris);
    add(ball(1, 0.029, 0.035, 0.008), m.eye, iris, 0, 0, 0.008);
    add(ball(0.0095), m.white, iris, -0.009, 0.013, 0.0145);
    eyes.push({ eye, iris });
    add(tube([onFace(s * 0.055, 0.062, 0.006), onFace(s * 0.1, 0.076, 0.008), onFace(s * 0.145, 0.061, 0.006)], [0.0085, 0.0105, 0.008], { seg: 20, sides: 14 }), m.hair, head);
    const cheek = add(ball(1, 0.03, 0.019, 0.004), m.blush, head);
    cheek.position.copy(onFace(s * 0.158, -0.086, -0.001));
    cheek.rotation.set(0.35, s * 0.72, 0);
    add(ball(0.055, 0.6, 1, 0.8), m.skin, head, s * 0.272, -0.035, -0.012);
  }
  add(ball(0.02, 1, 0.85, 0.9), m.skin, head).position.copy(onFace(0, -0.062, 0.006));
  add(tube([onFace(-0.038, -0.112, 0.002), onFace(0, -0.127, 0.003), onFace(0.038, -0.112, 0.002)], [0.005, 0.0062, 0.005], { seg: 20, sides: 12 }), m.mouth, head);

  /* hoodie */
  const torso = new T.Group();
  group.add(torso);
  const shape = [[0.475, 0.15, 0.118], [0.5, 0.186, 0.146], [0.6, 0.2, 0.156], [0.74, 0.194, 0.148], [0.87, 0.172, 0.13], [0.945, 0.118, 0.1], [0.99, 0.066, 0.066]];
  add(loft(Array.from({ length: 49 }, (_, i) => { const [y, a, b] = spline(shape, i / 48); return { c: V(0, y), u: V(1), v: V(0, 0, -1), a, b, n: 2.25 }; }), 60), m.hoodie, torso);
  add(loft([[0.462, 0.166], [0.468, 0.178], [0.505, 0.186], [0.512, 0.18]].map(([y, a]) => ({ c: V(0, y), u: V(1), v: V(0, 0, -1), a, b: a * 0.79, n: 2.25 })), 60), m.cuff, torso);
  const hood = add(new T.TorusGeometry(0.115, 0.046, 22, 56).scale(1.15, 1.06, 1), m.hoodie, torso, 0, 0.945, -0.03);
  hood.rotation.x = Math.PI / 2 + 0.24;
  add(ball(0.1, 1.15, 0.85, 0.55), m.hoodie, torso, 0, 0.885, -0.125);
  if (!sit) {
    for (const s of [-1, 1]) {
      add(tube([V(s * 0.045, 0.915, 0.12), V(s * 0.05, 0.86, 0.146), V(s * 0.05, 0.79, 0.156)], [0.006, 0.006, 0.006], { seg: 14, sides: 10 }), m.white, torso);
      add(ball(0.0095, 1, 1.4, 1), m.accent, torso, s * 0.05, 0.783, 0.157);
    }
    add(loft([[0.535, 0.112], [0.545, 0.12], [0.63, 0.1], [0.665, 0.074], [0.672, 0.066]].map(([y, a]) => ({ c: V(0, y, 0.095), u: V(1), v: V(0, 0, -1), a, b: 0.072, n: 3 })), 40), m.cuff, torso);
  }

  /* arms with mitten hands */
  const hands = [];
  let waver;
  for (const s of [-1, 1]) {
    const waving = pose === 'wave' && s === 1;
    const shoulder = V(s * 0.148, 0.885, 0);
    const elbow = sit ? V(s * 0.29, 0.77, 0.1) : waving ? V(0.31, 0.86, 0.05) : V(s * 0.258, 0.72, 0);
    const wrist = sit ? V(s * 0.17, 0.822, 0.33) : waving ? V(0.395, 1.05, 0.12) : V(s * 0.292, 0.575, 0.045);
    add(tube([V(s * 0.09, 0.9, 0), shoulder, shoulder.clone().lerp(elbow, 0.55).add(V(s * 0.012)), elbow], [0.05, 0.07, 0.068, 0.062], { seg: 34 }), m.hoodie);
    const fore = new T.Group();
    fore.position.copy(elbow);
    group.add(fore);
    const reach = wrist.clone().sub(elbow), at = (k) => reach.clone().multiplyScalar(k);
    add(tube([at(-0.2), at(0.2), at(0.6), at(1)], [0.056, 0.063, 0.06, 0.055], { seg: 34 }), m.hoodie, fore);
    const ring = add(new T.TorusGeometry(0.043, 0.0135, 14, 32), m.cuff, fore);
    ring.position.copy(at(0.97));
    ring.lookAt(ring.position.clone().add(reach));
    ring.quaternion.setFromUnitVectors(V(0, 0, 1), reach.clone().normalize());
    const hand = new T.Group();
    hand.position.copy(at(1)).addScaledVector(reach.clone().normalize(), 0.05);
    hand.quaternion.setFromUnitVectors(V(0, 1, 0), reach.clone().normalize());
    fore.add(hand);
    add(ball(0.054, 0.95, 1.25, 0.72), m.skin, hand);
    const thumb = add(ball(0.022, 0.85, 1.6, 0.85), m.skin, hand, -s * 0.045, -0.004, sit ? 0 : 0.02);
    thumb.rotation.z = s * 0.55;
    hands.push({ hand, s, y: hand.position.y });
    if (waving) waver = fore;
  }

  /* legs and trainers */
  for (const s of [-1, 1]) {
    const hip = V(s * 0.09, 0.5, 0), knee = sit ? V(s * 0.12, 0.525, 0.3) : V(s * 0.098, 0.34, 0.008), ankle = sit ? V(s * 0.125, 0.155, 0.31) : V(s * 0.102, 0.15, 0);
    add(tube(sit ? [hip, hip.clone().lerp(knee, 0.55), knee, V(s * 0.124, 0.4, 0.345), ankle] : [hip, knee, ankle], sit ? [0.1, 0.098, 0.088, 0.083, 0.078] : [0.1, 0.09, 0.08], { seg: 48 }), m.trousers);
    add(new T.TorusGeometry(0.066, 0.017, 14, 36).rotateX(Math.PI / 2), m.trousers, group, ankle.x, ankle.y + 0.008, ankle.z);
    add(new T.CylinderGeometry(0.046, 0.05, 0.09, 28), m.white, group, ankle.x, 0.105, ankle.z);
    const shoe = new T.Group();
    shoe.position.set(ankle.x, 0, ankle.z);
    shoe.rotation.y = s * 0.2;
    group.add(shoe);
    const section = (keys, n) => loft(Array.from({ length: 35 }, (_, i) => { const [z, y0, y1, w] = spline(keys, i / 34); return { c: V(0, (y0 + y1) / 2, z), u: V(1), v: V(0, 1), a: w, b: (y1 - y0) / 2, n }; }), 32);
    add(section([[-0.088, 0.03, 0.06, 0.012], [-0.08, 0.02, 0.1, 0.044], [-0.04, 0.02, 0.118, 0.058], [0.03, 0.02, 0.11, 0.063], [0.09, 0.02, 0.088, 0.068], [0.135, 0.02, 0.07, 0.056], [0.158, 0.026, 0.05, 0.014]], 2.4), m.trousers, shoe);
    add(section([[-0.096, 0.012, 0.024, 0.012], [-0.088, 0.001, 0.036, 0.048], [0, 0.001, 0.038, 0.066], [0.09, 0.001, 0.038, 0.074], [0.148, 0.001, 0.04, 0.056], [0.168, 0.012, 0.03, 0.012]], 3.2), m.shoe, shoe);
    add(ball(1, 0.052, 0.034, 0.05), m.shoe, shoe, 0, 0.044, 0.112);
    add(new T.CapsuleGeometry(0.008, 0.052, 6, 12).rotateZ(Math.PI / 2), m.accent, shoe, 0, 0.106, 0.052).rotation.x = 0.4;
  }

  let nextBlink = 2, blink = 1;
  const look = { x: 0, y: 0 };
  return {
    group,
    // t: seconds, dt: frame time, target: where to look (-1..1), typing: 0..1
    update(t, dt, target, typing = 0) {
      const k = dt ? 1 - Math.exp(-dt * 5) : 1;
      look.x += (target.x - look.x) * k;
      look.y += (target.y - look.y) * k;
      neck.rotation.set(look.y * 0.3 + Math.sin(t * 1.1) * 0.014, look.x * 0.65, Math.sin(t * 0.7) * 0.022);
      torso.scale.set(1, 1 + Math.sin(t * 1.8) * 0.006, 1);
      if (t > nextBlink) { blink = 0; nextBlink = t + 2.2 + Math.random() * 3; }
      blink = Math.min(1, blink + dt * 6);
      for (const { eye, iris } of eyes) {
        eye.scale.y = Math.max(0.08, Math.abs(blink * 2 - 1));
        iris.position.set(clamp(look.x) * 0.008 - clamp(-look.x) * 0.008, -clamp(look.y, -1, 1) * 0.008, 0);
      }
      for (const { hand, s, y } of hands) hand.position.y = y + typing * Math.max(0, Math.sin(t * 11 + s * 1.6) * Math.sin(t * 2.3 + s)) * 0.022;
      if (waver) waver.rotation.z = -0.05 + Math.sin(t * 5) * 0.24 * smooth(-0.5, 0.4, Math.sin(t * 0.9));
    },
  };
}
