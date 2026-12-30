// Project pictures: tiny clay scenes, each drawn once and kept as an image.
import * as T from './vendor/three.bundle.js';
import { V, C, clay, put, box, ball, rod, panel, slab, tube, daylight, shadowPlane } from './kit.js';

const badge = (parent, x, y, z, colour, kind) => { // small round tokens: a tick, a cross or a plus
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  put(g, rod(0.15, 0.15, 0.06).rotateX(Math.PI / 2), clay(colour, 0.5));
  const bar = (points) => put(g, tube(points.map(([a, b]) => V(a, b, 0.036)), points.map(() => 0.019), { seg: 14, sides: 12 }), clay('#ffffff', 0.5));
  if (kind === 'tick') bar([[-0.065, 0.005], [-0.02, -0.045], [0.072, 0.055]]);
  else for (const [a, b] of kind === 'plus' ? [[[-0.075, 0], [0.075, 0]], [[0, -0.075], [0, 0.075]]] : [[[-0.052, -0.052], [0.052, 0.052]], [[-0.052, 0.052], [0.052, -0.052]]]) bar([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b]);
  return g;
};

const outline = (points) => new T.Shape(new T.SplineCurve(points.map(([x, y]) => new T.Vector2(x, y))).getPoints(90));
const cut = (shape, depth, soft = 0.04) => new T.ExtrudeGeometry(shape, { depth, bevelSize: soft, bevelThickness: soft, bevelSegments: 6, curveSegments: 30 }).translate(0, 0, -depth / 2);

const scenes = {
  // a shield, a padlock and the bugs it keeps out
  threat: { tone: '#4b7be8', draw(s) {
    const shield = (k) => outline([[0, 0.62], [0.24, 0.55], [0.5, 0.47], [0.52, 0.1], [0.36, -0.34], [0, -0.64], [-0.36, -0.34], [-0.52, 0.1], [-0.5, 0.47], [-0.24, 0.55], [0, 0.62]].map(([x, y]) => [x * k, y * k]));
    const g = new T.Group();
    g.position.set(0, 0.86, 0);
    g.rotation.set(-0.05, -0.28, 0);
    s.add(g);
    put(g, cut(shield(1.12), 0.12), clay(C.white, 0.5));
    put(g, cut(shield(0.9), 0.05, 0.025), clay(C.orange, 0.5), 0, 0, 0.12);
    put(g, panel(0.42, 0.33, 0.12, 0.08, 0.035), clay(C.yellow, 0.5), 0, -0.1, 0.22);
    put(g, new T.TorusGeometry(0.13, 0.036, 16, 40, Math.PI), clay(C.white, 0.4), 0, 0.09, 0.21);
    put(g, rod(0.034, 0.034, 0.03).rotateX(Math.PI / 2), clay(C.navy), 0, -0.08, 0.285);
    put(g, panel(0.028, 0.09, 0.03, 0.01, 0.004), clay(C.navy), 0, -0.13, 0.285);
    const bug = (x, y, z, turn, colour, k = 1) => {
      const b = new T.Group();
      b.position.set(x, y, z);
      b.rotation.set(0.5, 0, turn);
      b.scale.setScalar(k);
      s.add(b);
      put(b, ball(0.17, 0.85, 1.05, 0.62), clay(colour, 0.45));
      put(b, ball(0.095, 1.1, 0.8, 0.8), clay('#2f2a38', 0.5), 0, 0.185, 0);
      put(b, box(0.012, 0.3, 0.02, 0.005), clay('#2f2a38'), 0, 0, 0.1);
      for (const e of [-1, 1]) {
        for (const l of [-0.09, 0.01, 0.11]) put(b, tube([V(e * 0.1, l, 0), V(e * 0.2, l + 0.02, 0.03), V(e * 0.25, l - 0.04, -0.03)], [0.015, 0.014, 0.012], { seg: 14, sides: 10 }), clay('#2f2a38'));
        put(b, tube([V(e * 0.03, 0.23, 0.03), V(e * 0.06, 0.31, 0.05), V(e * 0.12, 0.33, 0.05)], [0.01, 0.01, 0.012], { seg: 12, sides: 10 }), clay('#2f2a38'));
        put(b, ball(0.024), clay('#ffffff'), e * 0.04, 0.2, 0.065);
      }
    };
    bug(-1.02, 0.98, 0.1, 0.5, C.coral);
    bug(1.08, 1.16, -0.1, -0.7, C.coral, 0.85);
    bug(1.02, 0.36, 0.45, -1.1, '#a06be0', 0.8);
    badge(s, -0.86, 0.36, 0.45, C.leafDark, 'tick').rotation.set(-0.1, 0.3, 0.1);
  } },

  // one care process and the people around it
  care: { tone: '#7fd0c0', draw(s) {
    const g = new T.Group();
    g.position.set(-0.05, 0.84, -0.05);
    g.rotation.set(-0.12, 0.26, 0.04);
    s.add(g);
    put(g, panel(0.98, 1.28, 0.08, 0.11, 0.028), clay(C.wood));
    put(g, panel(0.82, 1.06, 0.03, 0.05, 0.008), clay(C.white, 0.7), 0, -0.05, 0.05);
    put(g, panel(0.36, 0.13, 0.08, 0.05, 0.02), clay(C.grey, 0.4), 0, 0.59, 0.07);
    const heart = outline([[0, 0.13], [0.09, 0.2], [0.2, 0.14], [0.2, 0.02], [0.1, -0.1], [0, -0.19], [-0.1, -0.1], [-0.2, 0.02], [-0.2, 0.14], [-0.09, 0.2], [0, 0.13]]);
    put(g, cut(heart, 0.05, 0.025), clay(C.coral, 0.45), -0.17, 0.27, 0.1);
    for (let i = 0; i < 2; i++) put(g, panel([0.24, 0.17][i], 0.045, 0.014, 0.02, 0.004), clay('#d6cdc0'), [0.23, 0.195][i], 0.33 - i * 0.1, 0.07);
    for (let i = 0; i < 3; i++) {
      put(g, panel(0.1, 0.1, 0.02, 0.03, 0.006), clay([C.leaf, C.leaf, '#d6cdc0'][i]), -0.29, -0.06 - i * 0.17, 0.075);
      put(g, panel([0.46, 0.38, 0.42][i], 0.05, 0.014, 0.022, 0.004), clay('#d6cdc0'), [0.05, 0.01, 0.03][i], -0.06 - i * 0.17, 0.07);
    }
    const person = (x, z, colour, hair, k = 1) => {
      const p = new T.Group();
      p.position.set(x, 0, z);
      p.scale.setScalar(k);
      s.add(p);
      put(p, new T.LatheGeometry([[0, 0], [0.17, 0], [0.19, 0.03], [0.175, 0.2], [0.11, 0.33], [0, 0.37]].map(([a, b]) => new T.Vector2(a, b)), 40), clay(colour, 0.55));
      put(p, ball(0.145), clay('#dca17a', 0.6), 0, 0.46, 0);
      put(p, new T.SphereGeometry(0.157, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.46), clay(hair, 0.55), 0, 0.47, -0.012).rotation.x = -0.35;
      for (const e of [-1, 1]) put(p, ball(0.016, 0.8, 1.1, 0.5), clay('#2b1a15', 0.3), e * 0.05, 0.455, 0.137);
    };
    person(-0.98, 0.32, C.sky, '#2a2222');
    person(-0.56, 0.72, C.white, '#6b4632', 0.85);
    person(0.84, 0.58, C.orange, '#2a2222');
    person(1.14, 0.12, C.navy, '#8a6a4a', 0.92);
    badge(s, 0.86, 1.36, 0.1, C.coral, 'plus').rotation.set(-0.1, -0.2, 0.12);
  } },

  // customers sorted by risk, next to the chart that ranks them
  churn: { tone: '#ffb84d', draw(s) {
    put(s, slab(2.0, 0.62, 0.09, 0.16, 0.03), clay(C.white, 0.5), 0, 0.045, -0.12);
    [[0.34, C.leaf], [0.56, C.leaf], [0.8, C.sky], [1.06, C.sky], [1.36, C.coral]].forEach(([h, c], i) => put(s, box(0.25, h, 0.25, 0.055), clay(c, 0.5), -0.74 + i * 0.37, 0.09 + h / 2, -0.14));
    put(s, tube([V(-0.8, 0.72, 0.06), V(-0.37, 0.92, 0.06), V(0, 1.12, 0.06), V(0.34, 1.4, 0.06), V(0.6, 1.66, 0.06)], [0.028, 0.028, 0.028, 0.028, 0.028], { seg: 50 }), clay(C.navy, 0.5));
    put(s, new T.ConeGeometry(0.085, 0.18, 30), clay(C.navy, 0.5), 0.665, 1.73, 0.06).rotation.z = -0.76;
    const phone = new T.Group();
    phone.position.set(-1.04, 0.44, 0.5);
    phone.rotation.set(-0.2, 0.42, 0.06);
    s.add(phone);
    put(phone, panel(0.44, 0.84, 0.07, 0.085, 0.025), clay(C.slate, 0.4));
    put(phone, panel(0.38, 0.74, 0.012, 0.055, 0.003), clay('#cfe3fa', 0.5), 0, 0, 0.035);
    for (let i = 0; i < 4; i++) put(phone, panel(0.045, 0.06 + i * 0.05, 0.02, 0.015, 0.005), clay(i === 3 ? '#b9c6d6' : C.navy), -0.1 + i * 0.066, -0.02 + (i * 0.05) / 2, 0.05);
    badge(s, 0.44, 0.33, 0.62, C.leafDark, 'tick').rotation.set(-0.15, -0.1, 0);
    badge(s, 0.83, 0.33, 0.52, C.coral, 'cross').rotation.set(-0.15, -0.25, 0);
  } },

  // a face inside a scan frame
  derma: { tone: '#f39a9a', draw(s) {
    const skin = clay('#e0a57c', 0.6), hair = clay('#5a3a2c', 0.55);
    const g = new T.Group();
    g.position.set(0, 0.88, -0.05);
    g.rotation.set(0.02, -0.16, 0);
    s.add(g);
    put(g, ball(0.5, 0.95, 1, 0.9), skin);
    for (const e of [-1, 1]) {
      put(g, ball(0.09, 0.6, 1, 0.8), skin, e * 0.475, -0.04, 0);
      const eye = put(g, ball(0.045, 0.85, 1.15, 0.5), clay('#2b1a15', 0.25), e * 0.17, 0.0, 0.42);
      put(eye, ball(0.012), clay('#ffffff'), -0.012, 0.018, 0.021, false);
      put(g, tube([V(e * 0.09, 0.115, 0.435), V(e * 0.17, 0.14, 0.425), V(e * 0.25, 0.11, 0.395)], [0.013, 0.016, 0.012], { seg: 18, sides: 12 }), hair);
    }
    put(g, ball(0.036, 1, 0.85, 0.9), skin, 0, -0.08, 0.455);
    put(g, tube([V(-0.08, -0.185, 0.418), V(0, -0.212, 0.425), V(0.08, -0.185, 0.418)], [0.01, 0.012, 0.01], { seg: 18, sides: 12 }), clay('#8c4336'));
    put(g, new T.SphereGeometry(0.535, 60, 30, 0, Math.PI * 2, 0, Math.PI * 0.4).scale(0.96, 1, 0.94), hair, 0, 0.03, -0.05).rotation.x = -0.4;
    put(g, ball(0.17), hair, 0, 0.62, -0.1);
    for (const [x, y, r] of [[0.25, -0.14, 0.02], [0.3, -0.08, 0.013], [0.2, -0.24, 0.015], [-0.27, -0.15, 0.016]]) put(g, ball(r, 1, 1, 0.4), clay('#b0563f'), x, y, 0.455 * Math.sqrt(1 - (x / 0.485) ** 2 - (y / 0.5) ** 2), false);
    const frame = new T.Group();
    frame.position.set(0, 0.9, 0.5);
    frame.rotation.y = -0.1;
    s.add(frame);
    for (const x of [-1, 1]) for (const y of [-1, 1]) put(frame, tube([V(x * 0.66, y * 0.36, 0), V(x * 0.66, y * 0.53, 0), V(x * 0.63, y * 0.6, 0), V(x * 0.55, y * 0.63, 0), V(x * 0.38, y * 0.63, 0)], [0.028, 0.028, 0.028, 0.028, 0.028], { seg: 34 }), clay('#ffffff', 0.4));
    put(frame, box(1.28, 0.022, 0.022, 0.01), new T.MeshBasicMaterial({ color: '#59d7ff' }), 0, -0.13, 0.02, false);
    const chart = (x, y, z, values, turn) => {
      const c = new T.Group();
      c.position.set(x, y, z);
      c.rotation.set(-0.05, turn, 0);
      s.add(c);
      put(c, panel(0.5, 0.42, 0.05, 0.08, 0.02), clay(C.white, 0.5));
      values.forEach(([h, colour], i) => put(c, panel(0.07, h, 0.02, 0.022, 0.006), clay(colour), -0.13 + i * 0.13, -0.13 + h / 2, 0.035));
    };
    chart(-1.14, 1.12, 0.12, [[0.26, C.coral], [0.18, C.amber], [0.1, C.leaf]], 0.38);
    chart(1.14, 0.66, 0.2, [[0.12, C.sky], [0.2, C.sky], [0.27, C.navy]], -0.4);
  } },
};

export const toneOf = (name) => scenes[name]?.tone ?? '#dfd2bf';

// Draws the named scene into each 2D canvas, sharing one short-lived renderer.
export function drawCovers(jobs, w = 1080, h = 675) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.VSMShadowMap;
  const cam = new T.PerspectiveCamera(20, w / h, 0.1, 30);
  cam.position.set(0, 1.95, 6.4);
  cam.lookAt(0, 0.8, 0);
  for (const { canvas, name } of jobs) {
    if (!scenes[name]) continue;
    const scene = new T.Scene();
    scene.background = new T.Color(scenes[name].tone);
    daylight(scene, { from: V(-2.2, 4, 4), target: V(0, 0.7, 0), size: 2.4 });
    shadowPlane(scene, 14, 14, 0.24, '#3a2230').rotation.x = -Math.PI / 2;
    scenes[name].draw(scene);
    renderer.render(scene, cam);
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(renderer.domElement, 0, 0);
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
  }
  renderer.dispose();
  renderer.forceContextLoss();
}
