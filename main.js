import { me, about, featured, more } from './content.js';

const $ = (q) => document.querySelector(q);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
};
const link = (href, text, cls = 'btn') => {
  const a = el('a', cls, text);
  a.href = href;
  if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
  return a;
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const still = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- content ---------- */

document.querySelectorAll('[data-text]').forEach((n) => { n.textContent = me[n.dataset.text]; });
document.querySelectorAll('[data-link]').forEach((n) => {
  const href = me[n.dataset.link];
  if (!href) return n.remove();
  n.href = href;
  n.target = '_blank';
  n.rel = 'noopener';
});

function card(title, ...children) {
  const c = el('div', 'card');
  c.append(el('h3', '', title), ...children);
  return c;
}
const skills = el('ul');
skills.append(...about.skills.map((s) => el('li', '', s)));
const e = about.education;
const cards = [
  card('About me', el('p', '', about.intro)),
  card('Education', el('p', '', e.degree), el('p', '', e.college), el('p', '', `${e.year}, ${e.score}`)),
  card('Skills', skills),
];
$('#cards').append(...cards);

const covers = [];
for (const p of featured) {
  const box = el('article', 'project');
  const cover = link(p.live ?? p.code, '', 'cover');
  cover.setAttribute('aria-hidden', 'true');
  cover.tabIndex = -1; // the button below goes to the same place
  const canvas = el('canvas');
  cover.append(canvas);
  covers.push({ canvas, name: p.cover, cover });
  const actions = el('div', 'actions');
  if (p.live) actions.append(link(p.live, 'Open live site'));
  if (p.code) actions.append(link(p.code, p.codeLabel ?? 'View code'));
  if (p.liveNote) actions.append(el('span', 'note', p.liveNote));
  box.append(cover, el('h3', '', p.name), el('p', 'what', p.what), el('p', 'did', p.did), el('p', 'tech', p.tech.join(', ')), actions);
  $('#featured').append(box);
}

for (const p of more) {
  const li = el('li');
  const a = link(p.url, '', '');
  const name = el('b', '', p.name);
  a.append(name, ...(p.tag ? [el('span', 'label', p.tag)] : []), el('span', 'w', p.what), el('span', 't', p.tech));
  li.append(a);
  $('#more').append(li);
}

if (me.email) $('#cta').href = `mailto:${me.email}`;
if (me.email) $('#links').append(link(`mailto:${me.email}`, 'Email me', 'btn solid'));
if (me.linkedin) $('#links').append(link(me.linkedin, 'LinkedIn'));
$('#links').append(link(me.github, 'GitHub', me.email ? 'btn' : 'btn solid'));
if (me.resume) $('#links').append(link(me.resume, 'Resume'));

/* ---------- optional sound: soft key clicks, made in the browser ---------- */

let audio, clicks;
$('#sound').onclick = (ev) => {
  const on = ev.currentTarget.getAttribute('aria-pressed') !== 'true';
  ev.currentTarget.setAttribute('aria-pressed', on);
  clearTimeout(clicks);
  if (!on) return;
  audio ??= new AudioContext();
  audio.resume();
  const noise = audio.createBuffer(1, audio.sampleRate * 0.03, audio.sampleRate);
  noise.getChannelData(0).forEach((_, i, a) => { a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 3; });
  const click = () => {
    if (scrollY < innerHeight * 0.6 && !document.hidden) {
      const src = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
      src.buffer = noise;
      filter.type = 'bandpass';
      filter.frequency.value = 1300 + Math.random() * 1500;
      gain.gain.value = 0.05 + Math.random() * 0.07;
      src.connect(filter).connect(gain).connect(audio.destination);
      src.start();
    }
    clicks = setTimeout(click, 70 + Math.random() * 130 + (Math.random() > 0.9 ? 500 : 0));
  };
  click();
};

/* ---------- scroll ---------- */

const hero = $('.hero'), aboutBox = $('.about'), work = $('.work'), contact = $('.contact'), bar = $('.bar');
const navLinks = [...document.querySelectorAll('.bar nav a')];
const pointer = { x: 0, y: 0 }, aimAt = { x: 0, y: 0 };
addEventListener('pointermove', (ev) => {
  aimAt.x = (ev.clientX / innerWidth) * 2 - 1;
  aimAt.y = (ev.clientY / innerHeight) * 2 - 1;
}, { passive: true });

let scenes, stages = {};
async function start() {
  scenes = await import('./scene.js');
  await Promise.all(['600 32px "JetBrains Mono"', '92px VT323', '800 82px Urbanist'].map((f) => document.fonts.load(f))).catch(() => {});
  stages.desk = scenes.createDesk($('#desk'));
  // build the rest one at a time, so the first screen appears quickly
  const later = [
    () => { stages.scan = scenes.createScan($('#scan')); },
    () => { stages.hello = scenes.createHello($('#hello')); },
    async () => {
      const { drawCovers, toneOf } = await import('./covers.js');
      covers.forEach((c) => c.cover.style.setProperty('--tone', toneOf(c.name)));
      drawCovers(covers);
    },
  ];
  for (const build of later) {
    await new Promise((done) => setTimeout(done, 60));
    await build();
  }
}
start().catch((err) => console.warn('3D is off, the page still works without it.', err));

const progress = (box) => clamp(-box.top / Math.max(1, box.height - innerHeight));
let shown = progress(aboutBox.getBoundingClientRect());
let before = performance.now(), time = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - before) / 1000);
  before = now;
  if (!still.matches) time += dt;
  const k = still.matches ? 1 : 1 - Math.exp(-dt * 8);
  const lift = clamp(scrollY / innerHeight);
  const aboutAt = aboutBox.getBoundingClientRect(), workAt = work.getBoundingClientRect(), contactAt = contact.getBoundingClientRect();
  shown += (progress(aboutAt) - shown) * k;
  for (const a of ['x', 'y']) pointer[a] += ((still.matches ? 0 : aimAt[a]) - pointer[a]) * k * 0.6;

  // the first screen tilts away like a sheet of paper
  hero.style.transform = lift > 0 && !still.matches ? `rotate(${(lift * 2.4).toFixed(3)}deg) scale(${(1 - smooth(0, 0.5, lift) * 0.07).toFixed(4)})` : '';
  const steps = [0.33, 0.5, 0.67];
  cards.forEach((c, i) => c.classList.toggle('on', shown > steps[i]));

  const onBlue = lift > 0.94 && aboutAt.bottom > 48;
  const here = contactAt.top < innerHeight * 0.5 ? '#contact' : workAt.top < innerHeight * 0.5 ? '#projects' : lift > 0.6 ? '#about' : '';
  bar.classList.toggle('blue', onBlue);
  bar.classList.toggle('moved', lift > 0.94);
  navLinks.forEach((n) => n.classList.toggle('on', n.hash === here));

  // draw only what is on screen
  const drawn = [];
  if (stages.desk && lift < 1) drawn.push(() => stages.desk.render(lift, time, dt, pointer));
  if (stages.scan && scrollY > 0 && aboutAt.bottom > 0) drawn.push(() => stages.scan.render(shown, time, dt, pointer));
  if (stages.hello && contactAt.top < innerHeight) drawn.push(() => stages.hello.render(clamp(1 - contactAt.top / innerHeight), time, dt, pointer));
  drawn.forEach((draw) => draw());
  if (drawn.length) scenes.adapt(dt);
}
requestAnimationFrame(tick);
