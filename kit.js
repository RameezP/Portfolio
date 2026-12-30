// Small modelling kit shared by the avatar, the scenes and the project covers.
import * as T from './vendor/three.bundle.js';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// The palette. Change a colour here and every scene follows.
export const C = {
  cream: '#f5efe6', white: '#fbf7f0', ink: '#2d2a24',
  orange: '#ff8c1a', amber: '#f0a63a', yellow: '#f3df83',
  wood: '#d9a45c', pine: '#ecd3a2', cork: '#ab8d79',
  coral: '#e8616c', sky: '#8fbdf0', cyan: '#4fc3f7', navy: '#263c70',
  leaf: '#8ed014', leafDark: '#5fae12', slate: '#4a4658', grey: '#a7a3ab',
};

export const clay = (color, roughness = 0.62, extra = {}) => new T.MeshStandardMaterial({ color, roughness, ...extra });

export function put(parent, geo, material, x = 0, y = 0, z = 0, shadow = true) {
  const mesh = new T.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

export const box = (w, h, d, r = 0.02) => new T.RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r, sx = 1, sy = 1, sz = 1) => new T.SphereGeometry(r, 40, 28).scale(sx, sy, sz);
export const rod = (top, bottom, h) => new T.CylinderGeometry(top, bottom, h, 36);

function plate(w, h, r) {
  const s = new T.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y)
    .lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}
// A plate facing +z with round corners and soft edges, centred on the origin.
export function panel(w, h, depth, r, soft = 0.015) {
  const b = Math.min(soft, depth / 2.1);
  return new T.ExtrudeGeometry(plate(w - b * 2, h - b * 2, Math.max(0.001, r - b)), { depth: depth - b * 2, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 14 })
    .translate(0, 0, -depth / 2 + b);
}
// The same plate lying flat, for table tops and seats.
export const slab = (w, d, h, r, soft = 0.02) => panel(w, d, h, r, soft).rotateX(-Math.PI / 2);

// Skin a set of cross-sections. Each ring: centre, two axes, two radii, squareness.
export function loft(rings, sides = 40) {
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

export const spline = (keys, t) => {
  const x = t * (keys.length - 1), i = Math.min(keys.length - 2, Math.floor(x)), f = x - i;
  const at = (k) => keys[clamp(k, 0, keys.length - 1)];
  return keys[0].map((_, j) => {
    const a = at(i - 1)[j], b = at(i)[j], c = at(i + 1)[j], d = at(i + 2)[j];
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  });
};

// A soft tube through points with rounded ends.
export function tube(points, radii, { seg = 40, sides = 28, round = true } = {}) {
  const curve = new T.CatmullRomCurve3(points, false, 'centripetal');
  const frames = curve.computeFrenetFrames(seg);
  const length = curve.getLength(), rings = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    let [r] = spline(radii.map((q) => [q]), t);
    if (round) {
      const end = Math.min(t, 1 - t) * length;
      if (end < r) r *= Math.sqrt(Math.max(0.0004, 1 - (1 - end / r) ** 2));
    }
    rings.push({ c: curve.getPointAt(t), u: frames.normals[i], v: frames.binormals[i], a: r, b: r });
  }
  return loft(rings, sides);
}

// A flat, pointed strip (a leaf or a lock of hair). `out` gives the direction its face points.
export function strip(points, width, thick, out, { seg = 30, sides = 22 } = {}) {
  const curve = new T.CatmullRomCurve3(points, false, 'centripetal');
  const rings = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, c = curve.getPointAt(t), tan = curve.getTangentAt(t);
    const side = tan.clone().cross(out(c, t)).normalize();
    const face = side.clone().cross(tan).normalize();
    rings.push({ c, u: side, v: face, a: Math.max(0.0008, width(t)), b: Math.max(0.0006, thick(t)) });
  }
  return loft(rings, sides);
}

export function plant(parent, material, leaves, { length = 0.6, width = 0.09, spread = 0.5 } = {}) {
  for (let i = 0; i < leaves; i++) {
    const a = i * 2.4 + 0.5, lean = spread * (0.45 + 0.55 * ((i * 0.618) % 1)), l = length * (0.72 + 0.28 * ((i * 0.38) % 1));
    const dir = V(Math.cos(a), 0, Math.sin(a));
    const at = (r, y) => dir.clone().multiplyScalar(r * lean).setY(y * l);
    put(parent, strip([at(0.04, 0), at(0.22, 0.45), at(0.62, 0.86), at(1.1, 0.96)], (t) => width * Math.sin(Math.PI * (0.12 + 0.88 * t)) ** 0.8, (t) => width * 0.2 * Math.sin(Math.PI * (0.1 + 0.9 * t)), () => dir.clone().multiplyScalar(-0.6).setY(1)), material[i % material.length]);
  }
}

export function paint(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

// Soft daylight. No tone mapping is used, so colours land close to the palette.
export function daylight(scene, { from = V(-2.2, 4.4, 3), target = V(0, 0.6, 0), size = 2.6, key = 1.6, fill = 2.0 } = {}) {
  const sun = new T.DirectionalLight('#fff4e4', key);
  sun.position.copy(from).add(target);
  sun.target.position.copy(target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 12 });
  sun.shadow.intensity = 0.62;
  sun.shadow.radius = 7;
  sun.shadow.blurSamples = 10;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target, new T.HemisphereLight('#ffffff', '#efd6ba', fill));
  return sun;
}

// An invisible surface that only shows shadows, so the scene sits straight on the page colour.
export function shadowPlane(scene, w, h, opacity = 0.2, color = '#a06428') {
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShadowMaterial({ color, opacity }));
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
