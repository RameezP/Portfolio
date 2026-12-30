// Three small 3D sets, each on its own canvas: the desk, the scan and the contact scene.
import * as T from './vendor/three.bundle.js';
import { V, C, clamp, smooth, clay, put, box, ball, rod, panel, slab, tube, plant, paint, daylight, shadowPlane } from './kit.js';
import { createAvatar } from './avatar.js';
import { laptopCode } from './content.js';

/* ---------- screens and stickers ---------- */

function codeScreen() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const g = canvas.getContext('2d');
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  const total = laptopCode.join('\n').length;
  const colour = (word) => /^@/.test(word) ? '#c08bff' : /^"/.test(word) ? '#b6e34a' : /^(class|return|new)$/.test(word) ? '#ff9f43' : /^[A-Z]/.test(word) ? '#ffd479' : '#eee9e2';
  let last = -1;
  return {
    texture,
    total,
    draw(count, cursor) {
      const key = count * 2 + (cursor ? 1 : 0);
      if (key === last) return;
      last = key;
      g.fillStyle = '#34363d';
      g.fillRect(0, 0, 1024, 640);
      g.fillStyle = '#2a2b31';
      g.fillRect(0, 0, 84, 640);
      ['#5aa9f0', '#4a4d57', '#4a4d57', '#4a4d57'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.roundRect(20, 24 + i * 62, 44, 44, 11); g.fill(); });
      g.font = '600 33px "JetBrains Mono", monospace';
      let left = count, x = 0, y = 0;
      laptopCode.forEach((line, i) => {
        const shown = line.slice(0, Math.max(0, left));
        if (left >= 0) {
          y = 62 + i * 48;
          x = 116;
          for (const word of shown.match(/"[^"]*"?|@?\w+|\s+|[^\w\s]/g) ?? []) {
            g.fillStyle = colour(word);
            g.fillText(word, x, y);
            x += g.measureText(word).width;
          }
        }
        left -= line.length + 1;
      });
      if (cursor) { g.fillStyle = '#ff9f43'; g.fillRect(x + 3, y - 28, 16, 36); }
      texture.needsUpdate = true;
    },
  };
}

const terminal = () => paint(640, 400, (g, w, h) => {
  g.fillStyle = '#34363d';
  g.fillRect(0, 0, w, h);
  [['#8fbdf0', 250], ['#eee9e2', 390], ['#b6e34a', 180], ['#eee9e2', 330], ['#ff9f43', 230], ['#b6e34a', 140]].forEach(([c, l], i) => { g.fillStyle = c; g.beginPath(); g.roundRect(44, 46 + i * 54, l, 20, 10); g.fill(); });
});

// a small bubble that floats up from the desk
const sticker = (text, colour) => {
  const map = paint(256, 256, (g) => {
    g.fillStyle = colour;
    g.beginPath();
    g.roundRect(18, 40, 220, 150, 62);
    g.fill();
    g.beginPath();
    g.moveTo(66, 176);
    g.lineTo(58, 232);
    g.lineTo(122, 184);
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = '800 82px Urbanist, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 128, 117);
  });
  return new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false }));
};

/* ---------- 1. the desk ---------- */

function deskSet() {
  const scene = new T.Scene();
  daylight(scene, { from: V(-2.4, 4.6, 3.4), target: V(0.1, 0.6, -0.2), size: 2.9 });
  const floor = shadowPlane(scene, 12, 6, 0.3); // stops at the wall
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 1.88;
  shadowPlane(scene, 12, 8, 0.24).position.set(0, 4, -1.12);
  const white = clay(C.white, 0.5), wood = clay(C.wood), pine = clay(C.pine), grey = clay(C.grey, 0.45), slate = clay(C.slate, 0.5);

  // rug
  [[1.5, C.amber], [1.24, C.yellow], [0.98, C.amber], [0.7, C.yellow]].forEach(([r, c], i) => put(scene, new T.CylinderGeometry(r, r, 0.018, 96), clay(c, 0.95), 0.02, 0.006 + i * 0.004, 0.2));

  // desk
  put(scene, slab(2.36, 0.86, 0.075, 0.2, 0.026), white, 0.12, 0.735, -0.52);
  for (const x of [-0.9, 1.14]) for (const z of [-0.8, -0.24]) {
    const leg = put(scene, rod(0.052, 0.036, 0.7), wood, x, 0.35, z);
    leg.rotation.set((z + 0.52) * 0.18, 0, x > 0.1 ? 0.05 : -0.05);
  }

  // monitor with the code being typed
  const screen = codeScreen();
  const monitor = new T.Group();
  monitor.position.set(0.58, 0.772, -0.66);
  monitor.rotation.y = -0.2;
  scene.add(monitor);
  put(monitor, slab(0.34, 0.2, 0.022, 0.06, 0.008), slate, 0, 0.011, 0);
  put(monitor, rod(0.034, 0.042, 0.16), slate, 0, 0.09, -0.02);
  const face = new T.Group();
  face.position.set(0, 0.43, 0.02);
  face.rotation.x = -0.05;
  monitor.add(face);
  put(face, panel(0.94, 0.6, 0.055, 0.055, 0.016), slate);
  put(face, new T.PlaneGeometry(0.876, 0.5475), new T.MeshBasicMaterial({ map: screen.texture }), 0, 0, 0.0285, false);

  // laptop on the left
  const laptop = new T.Group();
  laptop.position.set(-0.52, 0.773, -0.6);
  laptop.rotation.y = 0.3;
  scene.add(laptop);
  put(laptop, slab(0.5, 0.33, 0.02, 0.035, 0.007), grey, 0, 0.011, 0.05);
  put(laptop, slab(0.42, 0.15, 0.004, 0.015, 0.001), slate, 0, 0.022, 0.0, false);
  const lid = new T.Group();
  lid.position.set(0, 0.022, -0.115);
  lid.rotation.x = -0.22;
  laptop.add(lid);
  put(lid, panel(0.5, 0.33, 0.02, 0.03, 0.007), slate, 0, 0.165, 0);
  put(lid, new T.PlaneGeometry(0.462, 0.289), new T.MeshBasicMaterial({ map: terminal() }), 0, 0.166, 0.0105, false);

  // keyboard, with a few orange keys
  put(scene, slab(0.46, 0.17, 0.028, 0.04, 0.01), white, 0.04, 0.786, -0.24);
  const keyGeo = box(0.03, 0.014, 0.03, 0.006);
  const keys = new T.InstancedMesh(keyGeo, clay('#ffffff', 0.5), 48), m4 = new T.Matrix4(), c = new T.Color();
  for (let i = 0; i < 48; i++) {
    const col = i % 12, row = Math.floor(i / 12);
    keys.setMatrixAt(i, m4.makeTranslation(0.04 + (col - 5.5) * 0.0355, 0.804, -0.24 + (row - 1.5) * 0.0355));
    keys.setColorAt(i, c.set(i === 0 || i === 47 || i === 23 ? C.orange : row === 0 ? '#c6d3e4' : '#ded8d0'));
  }
  scene.add(keys);
  put(scene, ball(0.036, 0.85, 0.5, 1.25), white, 0.38, 0.781, -0.22);

  // a cup of chai
  const cup = new T.Group();
  cup.position.set(0.86, 0.773, -0.3);
  scene.add(cup);
  put(cup, new T.LatheGeometry([[0, 0], [0.045, 0], [0.056, 0.012], [0.062, 0.118], [0.056, 0.122], [0.05, 0.02], [0, 0.018]].map(([a, b]) => new T.Vector2(a, b)), 44), clay(C.orange, 0.45, { side: T.DoubleSide }));
  put(cup, new T.CircleGeometry(0.054, 36).rotateX(-Math.PI / 2), clay('#b5713a', 0.35), 0, 0.104, 0);
  put(cup, new T.TorusGeometry(0.033, 0.0105, 14, 28, Math.PI), clay(C.orange, 0.45), 0.058, 0.064, 0).rotation.z = -Math.PI / 2;
  const puff = paint(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,.95)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  const steam = Array.from({ length: 5 }, (_, i) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false }));
    s.userData.o = i / 5;
    cup.add(s);
    return s;
  });

  // headphones on a wooden stand
  const stand = new T.Group();
  stand.position.set(1.12, 0.773, -0.56);
  stand.rotation.y = 0.35;
  scene.add(stand);
  put(stand, rod(0.075, 0.08, 0.02), pine, 0, 0.01, 0);
  put(stand, rod(0.014, 0.016, 0.24), pine, 0, 0.13, 0);
  put(stand, new T.TorusGeometry(0.1, 0.017, 18, 44, Math.PI), clay(C.sky, 0.5), 0, 0.2, 0);
  for (const s of [-1, 1]) {
    put(stand, ball(0.056, 0.55, 1.05, 1), clay(C.sky, 0.5), s * 0.1, 0.17, 0);
    put(stand, ball(0.047, 0.4, 1, 1), clay(C.navy, 0.6), s * 0.079, 0.17, 0);
  }

  // swivel chair
  const chair = new T.Group();
  chair.position.set(-0.02, 0, 0.2);
  chair.rotation.y = 0.12;
  scene.add(chair);
  put(chair, slab(0.52, 0.48, 0.075, 0.15, 0.03), white, 0, 0.425, 0);
  put(chair, panel(0.5, 0.36, 0.06, 0.13, 0.026), white, 0, 0.71, 0.255).rotation.x = 0.1;
  put(chair, tube([V(0, 0.4, 0.12), V(0, 0.42, 0.29), V(0, 0.56, 0.3), V(0, 0.68, 0.28)], [0.024, 0.026, 0.026, 0.022], { seg: 30 }), grey);
  put(chair, rod(0.03, 0.036, 0.32), grey, 0, 0.25, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.35, x = Math.cos(a), z = Math.sin(a);
    put(chair, tube([V(0, 0.115, 0), V(x * 0.14, 0.1, z * 0.14), V(x * 0.27, 0.075, z * 0.27)], [0.032, 0.024, 0.019], { seg: 18 }), grey);
    put(chair, ball(0.036), slate, x * 0.27, 0.052, z * 0.27);
  }

  // shelf with books and a plant
  put(scene, slab(0.78, 0.25, 0.05, 0.06, 0.016), pine, -0.72, 1.62, -0.98);
  [[C.sky, 0.32, 0.075], [C.orange, 0.36, 0.09], [C.white, 0.3, 0.06], [C.coral, 0.33, 0.07]].reduce((x, [colour, h, w], i) => {
    const book = put(scene, box(w, h, 0.19, 0.014), clay(colour), x + w / 2, 1.645 + h / 2, -0.99);
    if (i === 3) { book.rotation.z = 0.16; book.position.x += 0.034; }
    return x + w + 0.006;
  }, -1.05);
  const small = new T.Group();
  small.position.set(-0.52, 1.645, -0.96);
  scene.add(small);
  put(small, new T.LatheGeometry([[0, 0], [0.06, 0], [0.09, 0.05], [0.086, 0.12], [0.074, 0.125], [0.07, 0.1], [0, 0.1]].map(([a, b]) => new T.Vector2(a, b)), 40), white);
  const greens = [clay(C.leaf, 0.55, { side: T.DoubleSide }), clay(C.leafDark, 0.55, { side: T.DoubleSide })];
  const sprout = new T.Group();
  sprout.position.y = 0.09;
  small.add(sprout);
  plant(sprout, greens, 8, { length: 0.17, width: 0.034, spread: 0.13 });

  // pinboard with a small system diagram
  const board = new T.Group();
  board.position.set(0.52, 1.92, -1.07);
  scene.add(board);
  put(board, panel(1.34, 0.8, 0.075, 0.11, 0.026), pine);
  put(board, panel(1.2, 0.66, 0.03, 0.06, 0.008), clay(C.cork, 0.95), 0, 0, 0.03);
  const note = (x, y, tilt, colour, lines) => {
    const paper = put(board, panel(0.25, 0.27, 0.008, 0.018, 0.003), clay(colour, 0.8), x, y, 0.056);
    paper.rotation.set(-0.07, 0, tilt);
    for (let i = 0; i < lines; i++) put(paper, panel(i === lines - 1 ? 0.1 : 0.17, 0.014, 0.004, 0.006, 0.001), clay('#9c948a', 0.9), i === lines - 1 ? -0.035 : 0, 0.03 - i * 0.042, 0.005, false);
    put(paper, rod(0.02, 0.014, 0.03).rotateX(Math.PI / 2), clay(C.coral, 0.4), 0, 0.095, 0.02);
    put(paper, ball(0.031, 1, 1, 0.6), clay(C.coral, 0.4), 0, 0.095, 0.04);
  };
  const string = (a, b) => put(board, tube([V(a[0], a[1], 0.1), V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.05, 0.085), V(b[0], b[1], 0.1)], [0.006, 0.006, 0.006], { seg: 24, sides: 10 }), clay(C.coral, 0.7));
  note(-0.38, 0.06, 0.07, C.white, 3);
  note(0.02, -0.09, -0.06, C.sky, 3);
  note(0.4, 0.07, -0.1, C.yellow, 3);
  string([-0.38, 0.15], [0.02, 0.005]);
  string([0.02, 0.005], [0.4, 0.165]);

  // the large plant
  const big = new T.Group();
  big.position.set(1.66, 0, 0.42);
  scene.add(big);
  put(big, new T.LatheGeometry([[0, 0], [0.17, 0], [0.2, 0.02], [0.265, 0.3], [0.285, 0.31], [0.29, 0.39], [0.262, 0.4], [0.25, 0.34], [0, 0.34]].map(([a, b]) => new T.Vector2(a, b)), 56), white);
  put(big, new T.CylinderGeometry(0.2545, 0.2265, 0.13, 56, 1, true), clay(C.sky, 0.6), 0, 0.185, 0);
  put(big, new T.CylinderGeometry(0.25, 0.25, 0.01, 48), clay('#6b4632', 0.95), 0, 0.345, 0);
  const leaves = new T.Group();
  leaves.position.y = 0.34;
  big.add(leaves);
  plant(leaves, greens, 9, { length: 0.78, width: 0.105, spread: 0.46 });

  const avatar = createAvatar('sit');
  avatar.group.position.set(-0.02, 0, 0.17);
  avatar.group.rotation.y = Math.PI;
  scene.add(avatar.group);

  const pops = [['{ }', C.cyan, -0.3, 1.36], ['200', C.orange, 1.16, 1.32], ['</>', C.coral, -0.98, 1.0]].map(([text, colour, x, y], i) => {
    const s = sticker(text, colour);
    s.userData = { x, y, o: i / 3 };
    scene.add(s);
    return s;
  });

  const aim = V(0.24, 1.0, -0.25);
  return {
    scene,
    frame(cam, p, t, dt, pointer, wide) {
      const yaw = 0.52 + pointer.x * 0.05, pitch = 0.4 - pointer.y * 0.03, r = wide ? 10 : 11.4;
      cam.position.set(Math.sin(yaw) * Math.cos(pitch) * r, Math.sin(pitch) * r, Math.cos(yaw) * Math.cos(pitch) * r).add(aim);
      cam.lookAt(aim);
      avatar.update(t, dt, { x: -0.34 + pointer.x * 0.12 + Math.sin(t * 0.5) * 0.24, y: 0.08 }, 1);
      const typed = (t * 11) % (screen.total + 40);
      screen.draw(t ? Math.min(screen.total, Math.floor(typed)) : screen.total, Math.floor(t * 2) % 2 === 0);
      leaves.rotation.z = Math.sin(t * 0.9) * 0.014;
      for (const s of steam) {
        const a = (t * 0.24 + s.userData.o) % 1;
        s.position.set(Math.sin(a * 5 + s.userData.o * 9) * 0.018, 0.13 + a * 0.22, 0);
        s.scale.setScalar(0.05 + a * 0.09);
        s.material.opacity = 0.75 * Math.sin(a * Math.PI);
      }
      for (const s of pops) {
        const a = (t * 0.16 + s.userData.o) % 1, show = smooth(0, 0.12, a) * (1 - smooth(0.62, 0.8, a));
        s.position.set(s.userData.x + Math.sin(a * 6) * 0.03, s.userData.y + a * 0.34, -0.5);
        s.scale.setScalar(0.21 * (0.5 + 0.5 * show));
        s.material.opacity = show;
      }
    },
  };
}

/* ---------- 2. the scan ---------- */

function scanSet(small) {
  const scene = new T.Scene();
  daylight(scene, { from: V(-1.6, 3.4, 4), target: V(0, 0.8, 0), key: 1.7, fill: 2.1 }).castShadow = false; // nothing here needs a shadow map
  const top = V(0, 1, 0);
  const solid = new T.Plane(top, 0);
  const uniforms = { uH: { value: -1 }, uT: { value: 0 } };
  const holo = new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vP, vN, vV;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.);
        vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uH, uT; varying vec3 vP, vN, vV;
      void main() {
        if (vP.y > uH) discard;
        float rim = pow(1. - abs(dot(normalize(vN), normalize(vV))), 1.7);
        float line = smoothstep(.35, .9, sin((vP.y - uT * .025) * 330.) * .5 + .5);
        float edge = exp(-pow((uH - vP.y) / .012, 2.)) + .35 * exp(-(uH - vP.y) / .05);
        vec3 c = mix(vec3(.0, .28, .85), vec3(.12, .82, 1.), rim);
        gl_FragColor = vec4(c, .1 + .72 * rim + .16 * line + edge);
        #include <colorspace_fragment>
      }`,
  });

  const body = createAvatar('stand', { planes: [solid] }), ghost = createAvatar('stand', { override: holo });
  const figure = new T.Group();
  figure.add(body.group, ghost.group);
  scene.add(figure);

  // pedestal
  const blue = (color) => new T.MeshBasicMaterial({ color });
  const cyan = new T.MeshBasicMaterial({ color: '#4fd2ff' });
  const base = 0.2;
  put(scene, new T.CylinderGeometry(0.5, 0.56, 0.06, 80), blue('#07367f'), 0, 0.03, 0);
  put(scene, new T.CylinderGeometry(0.47, 0.5, 0.05, 80), blue('#062b69'), 0, 0.09, 0);
  put(scene, new T.CylinderGeometry(0.5, 0.47, 0.06, 80), blue('#0a4c9e'), 0, 0.15, 0);
  put(scene, new T.TorusGeometry(0.465, 0.014, 12, 100).rotateX(Math.PI / 2), cyan, 0, 0.183, 0, false);
  put(scene, new T.TorusGeometry(0.502, 0.006, 8, 100).rotateX(Math.PI / 2), cyan, 0, 0.115, 0, false);
  put(scene, new T.CylinderGeometry(0.452, 0.452, 0.012, 80), blue('#0d63bd'), 0, 0.178, 0);
  figure.position.y = base - 0.016;

  // light rising from the pedestal
  const beam = new T.Mesh(new T.CylinderGeometry(0.72, 0.46, 1.25, 80, 1, true), new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uA: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uA; varying vec2 vUv; void main() { gl_FragColor = vec4(.1, .6, 1., uA * pow(1. - vUv.y, 1.8)); }',
  }));
  beam.position.y = base + 0.6;
  scene.add(beam);

  // curved grid floor with a dot on every crossing
  const grid = new T.Mesh(new T.PlaneGeometry(26, 26, 90, 90).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vP; void main() { vec3 p = position; vP = p.xz; float d = length(p.xz); p.y += .018 * d * d - .01; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: /* glsl */ `
      varying vec2 vP;
      void main() {
        vec2 g = abs(fract(vP / .62 - .5) - .5) * .62, w = fwidth(vP);
        float line = 1. - min(smoothstep(0., 1.4, g.x / w.x), smoothstep(0., 1.4, g.y / w.y));
        float dot_ = 1. - smoothstep(.014, .026, length(g));
        float fade = smoothstep(7.5, 1., length(vP));
        gl_FragColor = vec4(mix(vec3(.18, .62, .95), vec3(.45, .85, 1.), dot_), fade * (line * .3 + dot_ * .85));
      }`,
  }));
  scene.add(grid);
  const shade = new T.Mesh(new T.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({
    transparent: true, depthWrite: false, map: paint(256, 256, (g) => {
      const r = g.createRadialGradient(128, 128, 40, 128, 128, 128);
      r.addColorStop(0, 'rgba(0,18,74,.75)');
      r.addColorStop(1, 'rgba(0,18,74,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 256, 256);
    }),
  }));
  shade.position.y = 0.004;
  scene.add(shade);

  // drifting dust
  const N = small ? 70 : 150, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) pos.set([(Math.random() - 0.5) * 9, Math.random() * 3.4, (Math.random() - 0.5) * 6 - 1], i * 3);
  const dust = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pos, 3)), new T.PointsMaterial({ color: '#4fbdf5', size: 0.018, transparent: true, opacity: 0.7, depthWrite: false }));
  scene.add(dust);

  // the counter on the pedestal
  const readout = document.createElement('canvas');
  readout.width = 256;
  readout.height = 96;
  const g = readout.getContext('2d'), map = new T.CanvasTexture(readout);
  map.colorSpace = T.SRGBColorSpace;
  const counter = new T.Mesh(new T.PlaneGeometry(0.29, 0.109), new T.MeshBasicMaterial({ map, transparent: true, depthTest: false }));
  counter.position.set(0, 0.085, 0.575);
  scene.add(counter);
  let last = -1;

  return {
    scene,
    frame(cam, p, t, dt, pointer, wide) {
      const land = smooth(0.1, 0.27, p), scan = smooth(0.36, 0.86, p);
      figure.position.y = base - 0.016 + (1 - land) * 1.5;
      const h = scan === 0 ? -1 : base - 0.03 + scan * 1.62;
      solid.constant = -h;
      uniforms.uH.value = h;
      uniforms.uT.value = t;
      beam.material.uniforms.uA.value = 0.06 + 0.42 * scan;
      const turn = (0.55 - p) * 0.55 + pointer.x * 0.1, r = wide ? 6.9 : 8.8;
      const tilt = 0.17 - pointer.y * 0.02 + 0.16 * smooth(0.8, 1, p), at = 0.98 - 0.14 * smooth(0.8, 1, p);
      cam.position.set(Math.sin(turn) * Math.cos(tilt) * r, at + Math.sin(tilt) * r, Math.cos(turn) * Math.cos(tilt) * r);
      cam.lookAt(0, at, 0);
      counter.quaternion.copy(cam.quaternion);
      counter.position.set(Math.sin(turn) * 0.6, 0.085, Math.cos(turn) * 0.6);
      const look = { x: turn * 0.9 + pointer.x * 0.5, y: pointer.y * 0.35 };
      body.update(t, dt, look);
      ghost.update(t, dt, look);
      dust.rotation.y = t * 0.012;
      const n = Math.round(scan * 100);
      if (n !== last) {
        last = n;
        g.fillStyle = '#06265c';
        g.fillRect(0, 0, 256, 96);
        g.fillStyle = '#9be4ff';
        g.font = '92px VT323, monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(`${n}%`, 128, 52);
        map.needsUpdate = true;
      }
    },
  };
}

/* ---------- 3. say hello ---------- */

export function server(parent, x, z, turn, units, colour) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  g.rotation.y = turn;
  parent.add(g);
  const h = units * 0.2 + 0.1;
  put(g, box(0.62, h, 0.5, 0.055), clay(C.white, 0.5), 0, h / 2, 0);
  const lamps = [];
  for (let u = 0; u < units; u++) {
    const y = 0.15 + u * 0.2;
    put(g, panel(0.5, 0.145, 0.03, 0.035, 0.01), clay(u % 2 ? colour : C.slate, 0.55), 0, y, 0.25);
    for (let i = 0; i < 3; i++) put(g, panel(0.022, 0.075, 0.012, 0.01, 0.003), clay(C.white, 0.6), -0.185 + i * 0.045, y, 0.268, false);
    for (let i = 0; i < 2; i++) {
      const lamp = put(g, ball(0.017, 1, 1, 0.6), new T.MeshBasicMaterial({ color: i ? C.leaf : '#ffd257' }), 0.13 + i * 0.055, y, 0.27, false);
      lamp.userData.o = u * 1.7 + i * 2.6 + x * 5;
      lamps.push(lamp);
    }
  }
  return lamps;
}

function helloSet() {
  const scene = new T.Scene();
  daylight(scene, { from: V(-2.4, 4.4, 3.2), target: V(0.3, 0.5, -0.2), size: 3.1 });
  shadowPlane(scene, 14, 14, 0.32).rotation.x = -Math.PI / 2;
  const lamps = [...server(scene, 1.02, -0.62, -0.38, 6, C.orange), ...server(scene, 1.62, 0.0, -0.55, 3, C.sky), ...server(scene, -0.6, -1.25, 0.3, 4, C.sky)];

  // cables from the servers across the floor
  const cable = (points, colour) => put(scene, tube(points.map(([x, z, y = 0.022]) => V(x, y, z)), points.map(() => 0.02), { seg: 90, sides: 14 }), clay(colour, 0.6));
  cable([[0.86, -0.3], [0.62, 0.1], [0.98, 0.44], [1.3, 0.36], [1.42, 0.2]], C.coral);
  cable([[-0.52, -0.96], [-0.3, -0.6], [0.3, -0.66], [0.78, -0.4]], C.orange);

  // letters on the floor
  const letter = (x, z, turn, colour, tilt = 0) => {
    const g = new T.Group();
    g.position.set(x, 0.016 + tilt * 0.12, z);
    g.rotation.set(tilt, turn, 0, 'YXZ');
    scene.add(g);
    put(g, slab(0.36, 0.24, 0.022, 0.028, 0.008), clay(colour, 0.7));
    for (const s of [-1, 1]) put(g, tube([V(s * 0.165, 0.013, -0.1), V(0, 0.013, 0.02)], [0.0055, 0.0055], { seg: 6, sides: 8 }), clay('#b9ae9f', 0.8), 0, 0, 0, false);
    put(g, rod(0.026, 0.026, 0.012), clay(C.coral, 0.5), 0, 0.014, 0.022, false);
  };
  letter(-0.62, 0.36, 0.5, C.white);
  letter(-0.44, 0.52, -0.25, C.sky, 0.1);
  letter(0.62, 0.72, 0.9, C.white);
  letter(-1.15, 0.1, -0.7, C.yellow);

  const avatar = createAvatar('wave');
  scene.add(avatar.group);
  const aim = V(0.12, 0.72, 0);
  return {
    scene,
    frame(cam, p, t, dt, pointer, wide) {
      const yaw = -0.12 + pointer.x * 0.06, pitch = 0.36 - pointer.y * 0.03, r = (wide ? 7.6 : 9.6) + (1 - p) * 0.8;
      cam.position.set(Math.sin(yaw) * Math.cos(pitch) * r, Math.sin(pitch) * r, Math.cos(yaw) * Math.cos(pitch) * r).add(aim);
      cam.lookAt(aim);
      avatar.update(t, dt, { x: -0.1 + pointer.x * 0.6, y: pointer.y * 0.35 - 0.2 });
      for (const l of lamps) l.scale.setScalar(Math.sin(t * 5 + l.userData.o) > -0.3 ? 1 : 0.55);
    },
  };
}

/* ---------- stages ---------- */

let quality = 1; // shared, so a slow machine is only measured once
const stages = [];

function createStage(canvas, set, view) {
  const small = innerWidth < 860;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.VSMShadowMap;
  renderer.shadowMap.autoUpdate = false; // soft shadows are costly, so refresh them only every few frames
  renderer.localClippingEnabled = true;
  const cam = new T.PerspectiveCamera(view.fov, 1, 0.1, 40);
  let w = 1, h = 1, wide = true, count = 0;
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    wide = w >= 860;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75) * quality);
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
  }
  addEventListener('resize', resize);
  resize();
  const stage = {
    resize,
    render(p, t, dt, pointer) {
      set.frame(cam, p, t, dt, pointer, wide);
      // keep the subject beside the text on wide screens and below it on phones;
      // narrower windows pull back so nothing important is cut off
      cam.fov = wide ? view.fov * clamp(1.55 / cam.aspect, 1, 1.5) : view.fov * 1.12;
      cam.setViewOffset(w, h, wide ? -w * view.right : 0, wide ? h * (view.up ?? 0) : -h * view.down, w, h);
      cam.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate = count++ % view.every === 0;
      renderer.render(set.scene, cam);
    },
  };
  stages.push(stage);
  return stage;
}

export const createDesk = (canvas) => createStage(canvas, deskSet(), { fov: 19.5, right: 0.2, down: 0.17, every: 8 });
export const createScan = (canvas) => createStage(canvas, scanSet(innerWidth < 860), { fov: 19, right: 0, down: -0.1, up: 0.015, every: 8 });
export const createHello = (canvas) => createStage(canvas, helloSet(), { fov: 19, right: 0.17, down: 0.2, every: 3 });

// On slow machines, lower the resolution a step at a time until it runs smoothly.
let frames = 0, spent = 0, slowBefore = 0, settled = false;
export function adapt(dt) {
  if (settled) return;
  spent += dt;
  if (++frames < 50) return;
  const slow = spent / frames, was = quality;
  if (slowBefore && slow > slowBefore * 0.92) { // the last step did not help, so go back to full sharpness
    quality = 1;
    settled = true;
  } else if (slow > 0.024 && quality > 0.55) {
    slowBefore = slow;
    quality -= 0.15;
  } else slowBefore = 0;
  frames = spent = 0;
  if (quality !== was) stages.forEach((s) => s.resize());
}
