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

for (const p of featured) {
  const box = el('article', 'project');
  const info = el('div', 'info');
  const actions = el('div', 'actions');
  if (p.live) actions.append(link(p.live, 'Open live site', 'btn solid'));
  if (p.code) actions.append(link(p.code, p.codeLabel ?? 'View code'));
  if (p.liveNote) actions.append(el('span', 'note', p.liveNote));
  info.append(el('h3', '', p.name), el('p', 'what', p.what), el('p', 'did', p.did), el('p', 'tech', p.tech.join(', ')), actions);

  const flow = el('div', p.hub ? 'flow hub' : 'flow');
  flow.style.setProperty('--d', `${p.flow.length * 0.9 + 1.2}s`);
  const node = (text, i) => { const n = el('div', 'node', text); n.style.setProperty('--i', i); return n; };
  const wire = (i) => { const w = el('div', 'wire'); w.style.setProperty('--i', i); return w; };
  if (p.hub) {
    const spokes = el('div', 'spokes');
    spokes.append(...p.flow.slice(1).map((s) => node(s, 1)));
    flow.append(node(p.flow[0], 0), wire(0), spokes);
  } else {
    p.flow.forEach((s, i) => { if (i) flow.append(wire(i - 1)); flow.append(node(s, i)); });
  }
  box.append(info, flow);
  $('#featured').append(box);
}

for (const p of more) {
  const li = el('li');
  const a = link(p.url, '', '');
  const name = el('b', '', p.name);
  if (p.tag) name.append(el('span', 'tag', p.tag));
  a.append(name, el('span', 'w', p.what), el('span', 't', p.tech));
  li.append(a);
  $('#more').append(li);
}

if (me.email) $('#links').append(link(`mailto:${me.email}`, 'Email me', 'btn solid'));
if (me.linkedin) $('#links').append(link(me.linkedin, 'LinkedIn'));
$('#links').append(link(me.github, 'GitHub', me.email ? 'btn' : 'btn solid'));
if (me.resume) $('#links').append(link(me.resume, 'Resume'));

/* ---------- optional sound: soft key clicks, made in the browser ---------- */

let audio, clicks;
$('#sound').onclick = (ev) => {
  const on = ev.currentTarget.getAttribute('aria-pressed') !== 'true';
  ev.currentTarget.setAttribute('aria-pressed', on);
  ev.currentTarget.textContent = on ? 'Sound on' : 'Sound off';
  clearTimeout(clicks);
  if (!on) return;
  audio ??= new AudioContext();
  audio.resume();
  const noise = audio.createBuffer(1, audio.sampleRate * 0.03, audio.sampleRate);
  noise.getChannelData(0).forEach((_, i, a) => { a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 3; });
  const click = () => {
    if (active === 'desk' && !document.hidden) {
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

const hero = $('.hero'), aboutBox = $('.about'), work = $('.work'), contact = $('.contact');
const navLinks = [...document.querySelectorAll('.bar nav a')];
const heroText = $('.hero-text'), veil = $('#veil');
const progress = (n) => { const r = n.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

let active = 'desk';
const pointer = { x: 0, y: 0 }, aimAt = { x: 0, y: 0 };
addEventListener('pointermove', (ev) => {
  aimAt.x = (ev.clientX / innerWidth) * 2 - 1;
  aimAt.y = (ev.clientY / innerHeight) * 2 - 1;
}, { passive: true });

let stage;
try {
  const { createStage } = await import('./scene.js');
  await document.fonts.load('500 32px "JetBrains Mono"').catch(() => {});
  stage = createStage($('#stage'));
} catch (err) {
  console.warn('3D scene is off, the page still works without it.', err);
}

const shown = { hero: progress(hero), about: progress(aboutBox) };
let before = performance.now(), time = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - before) / 1000);
  before = now;
  if (!still.matches) time += dt;
  const k = still.matches ? 1 : 1 - Math.exp(-dt * 7);
  shown.hero += (progress(hero) - shown.hero) * k;
  shown.about += (progress(aboutBox) - shown.about) * k;
  for (const a of ['x', 'y']) pointer[a] += ((still.matches ? 0 : aimAt[a]) - pointer[a]) * k * 0.6;

  const aboutTop = aboutBox.getBoundingClientRect().top;
  const workTop = work.getBoundingClientRect().top, workEnd = work.getBoundingClientRect().bottom;
  const h = shown.hero, a = shown.about;

  heroText.style.opacity = 1 - ease(0.04, 0.2, h);
  heroText.style.visibility = h > 0.2 ? 'hidden' : 'visible';
  const steps = [0.12, 0.38, 0.62];
  cards.forEach((c, i) => c.classList.toggle('on', a > steps[i] && workTop > innerHeight * 0.35));

  const contactOn = workEnd < innerHeight * 1.2;
  active = contactOn ? 'servers' : aboutTop <= 0 ? 'portrait' : 'desk';
  const edge = active === 'desk' ? ease(0.86, 0.985, h) : active === 'portrait' ? 1 - ease(0, 0.06, a) : 0;
  veil.style.opacity = edge;

  const here = contactOn && workEnd < innerHeight * 0.6 ? '#contact' : workTop < innerHeight * 0.5 ? '#projects' : aboutTop < innerHeight * 0.3 ? '#about' : '';
  $('.bar').classList.toggle('over', here === '#projects');
  navLinks.forEach((n) => n.classList.toggle('on', n.hash === here));

  // the projects section covers the canvas, so skip drawing behind it
  const covered = workTop <= 0 && workEnd >= innerHeight;
  if (!stage || covered) return;
  if (active === 'desk') stage.render('desk', h, time, dt, pointer, 1 - ease(0.05, 0.55, h));
  else if (active === 'portrait') stage.render('portrait', a, time, dt, pointer, 0);
  else stage.render('servers', clamp(1 - contact.getBoundingClientRect().top / innerHeight), time, dt, pointer, 1);
}
requestAnimationFrame(tick);
