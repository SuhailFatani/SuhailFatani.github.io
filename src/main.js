// Motion and interactions. Edit here, then run `npm run build`.
import { animate, createTimeline, stagger } from 'animejs';
import Lenis from 'lenis';

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
window.__animReady = true;

/* ---------- Theme toggle ---------- */
const themeBtn = document.querySelector('.theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');
const setTheme = (t) => {
  root.dataset.theme = t;
  themeMeta?.setAttribute('content', t === 'dark' ? '#0a0a0a' : '#fafafa');
  try { localStorage.setItem('theme', t); } catch (e) {}
};
setTheme(root.dataset.theme || 'dark');
themeBtn?.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

/* ---------- Smooth scroll ---------- */
let lenis = null;
if (!reduceMotion) {
  lenis = new Lenis({ duration: 1.1, smoothWheel: true });
  const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

// In-page links (dock, buttons) scroll smoothly
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: -24 });
    else target.scrollIntoView();
    history.replaceState(null, '', a.getAttribute('href'));
  });
});

/* ---------- Reveal on load and on scroll ---------- */
const reveal = (els) => animate(els, {
  opacity: [0, 1],
  y: [16, 0],
  filter: ['blur(4px)', 'blur(0px)'],
  duration: 700,
  delay: stagger(70),
  ease: 'outQuart',
});

const all = [...document.querySelectorAll('.reveal')];
if (reduceMotion) {
  all.forEach((el) => { el.style.opacity = 1; });
} else {
  // Hero: banner and avatar first, then the text block
  animate('.banner', { opacity: [0, 1], scale: [1.02, 1], duration: 900, ease: 'outQuart' });
  animate('.hero-row', { opacity: [0, 1], y: [12, 0], duration: 700, delay: 150, ease: 'outQuart' });

  const io = new IntersectionObserver((entries) => {
    const batch = entries.filter((e) => e.isIntersecting).map((e) => e.target);
    if (!batch.length) return;
    batch.forEach((el) => io.unobserve(el));
    reveal(batch);
  }, { rootMargin: '0px 0px -8% 0px' });
  all.forEach((el) => io.observe(el));
}

/* ---------- Rotating role, inside a Figma-style selection box ---------- */
const sel = document.querySelector('.selection');
if (sel && !reduceMotion) {
  const words = sel.dataset.words.split('|');
  const textEl = sel.querySelector('.selection-text');
  let i = 0;

  // Measure a word's width without showing it
  const probe = textEl.cloneNode();
  Object.assign(probe.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'nowrap' });
  sel.appendChild(probe);
  const widthOf = (w) => { probe.textContent = w; return probe.getBoundingClientRect().width; };

  // Split a word into letter spans (built with DOM methods, no HTML strings)
  const setChars = (w) => {
    textEl.replaceChildren(...w.split('').map((c) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      return s;
    }));
    return textEl.querySelectorAll('.ch');
  };

  textEl.style.width = `${widthOf(words[0])}px`;

  setInterval(() => {
    if (document.hidden) return;
    i = (i + 1) % words.length;
    const next = words[i];
    const out = setChars(textEl.textContent);
    animate(out, {
      opacity: [1, 0], y: [0, -8], duration: 240, delay: stagger(10), ease: 'inQuad',
      onComplete: () => {
        const inc = setChars(next);
        inc.forEach((c) => { c.style.opacity = 0; });
        animate(textEl, { width: widthOf(next), duration: 420, ease: 'inOutQuart' });
        animate(inc, { opacity: [0, 1], y: [8, 0], duration: 380, delay: stagger(16, { start: 120 }), ease: 'outQuart' });
      },
    });
  }, 2800);
}

/* ---------- Banner: a cursor working on the canvas ---------- */
const banner = document.querySelector('.banner');
const cursor = document.querySelector('.cursor');
if (banner && cursor && !reduceMotion && matchMedia('(min-width: 681px)').matches) {
  const bw = () => banner.clientWidth;
  const tl = createTimeline({ loop: true, autoplay: false })
    .add(cursor, { x: () => bw() * 0.44 + 150, y: 70, duration: 1400, ease: 'inOutQuart' })
    .add('.chip-agent', { scale: [1, 0.97, 1], duration: 300, ease: 'outQuad' })
    .add(cursor, { x: () => bw() * 0.44 + 230, y: 110, duration: 1200, ease: 'inOutQuart' }, '+=500')
    .add('.chip-finding', { scale: [1, 0.97, 1], duration: 300, ease: 'outQuad' })
    .add(cursor, { x: () => bw() - 110, y: 172, duration: 1400, ease: 'inOutQuart' }, '+=500')
    .add('.chip-btn', { scale: [1, 0.94, 1], duration: 320, ease: 'outQuad' })
    .add(cursor, { x: () => bw() * 0.3, y: 140, duration: 1600, ease: 'inOutQuart' }, '+=700');

  // "Agent is thinking..." dots
  const dots = createTimeline({ loop: true, autoplay: false })
    .add('.ellipsis i', { opacity: [0.2, 1, 0.2], duration: 900, delay: stagger(150), ease: 'inOutSine' });

  // Only animate while the banner is on screen
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { tl.play(); dots.play(); } else { tl.pause(); dots.pause(); }
  }).observe(banner);
}

/* ---------- Dock: highlight the section in view ---------- */
const dockLinks = [...document.querySelectorAll('.dock a[href^="#"]')];
const sections = dockLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
const spy = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    dockLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${e.target.id}`));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach((s) => spy.observe(s));

/* ---------- Run an animation once, the first time an element scrolls into view ---------- */
const onceInView = (el, fn, margin = '0px 0px -12% 0px') => {
  if (!el) return;
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    fn();
  }, { rootMargin: margin });
  io.observe(el);
};

/* ---------- Numbers count up ---------- */
const countUp = (els) => els.forEach((el) => {
  const end = Number(el.dataset.count);
  if (reduceMotion || !end) return;
  const o = { v: 0 };
  el.textContent = '0';
  animate(o, {
    v: end, duration: 1400, ease: 'outExpo',
    onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('en'); },
  });
});
document.querySelectorAll('.stats, .gh-stats').forEach((box) => {
  onceInView(box, () => countUp([...box.querySelectorAll('[data-count]')]));
});

/* ---------- GitHub grid: squares appear column by column ---------- */
const ghRects = [...document.querySelectorAll('.gh-grid rect')];
if (ghRects.length && !reduceMotion) {
  ghRects.forEach((r) => { r.style.opacity = 0; });
  onceInView(document.querySelector('.gh-card'), () => {
    animate(ghRects, {
      opacity: [0, 1],
      scale: [0.3, 1],
      duration: 500,
      delay: (el) => Number(el.dataset.c) * 22 + Math.random() * 60,
      ease: 'outBack(1.4)',
    });
  });
}

/* ---------- Design system demo: the behaviour file is read line by line ---------- */
if (!reduceMotion) {
  const ds = document.querySelector('.ds-demo');
  const lines = ds ? [...ds.querySelectorAll('.ds-line')] : [];
  const agentRows = ds ? [...ds.querySelectorAll('.ds-agent-row')] : [];
  [...lines, ...agentRows].forEach((l) => { l.style.opacity = 0; });
  onceInView(ds, () => {
    createTimeline()
      .add(lines, { opacity: [0, 1], x: [-6, 0], duration: 380, delay: stagger(90), ease: 'outQuart' })
      .add(agentRows, { opacity: [0, 1], y: [6, 0], duration: 420, delay: stagger(260), ease: 'outQuart' }, '-=200');
  });

  /* ---------- Tower demo: the trace runs, then the finding points at its evidence ---------- */
  const tower = document.querySelector('.tower-demo');
  if (tower) {
    const bars = [...tower.querySelectorAll('.trace-bar b')];
    const finding = tower.querySelector('.finding');
    const evRow = tower.querySelector('.trace-row.is-evidence');
    bars.forEach((b) => { b.style.transform = 'scaleX(0)'; });
    finding.style.opacity = 0;
    onceInView(tower, () => {
      createTimeline()
        .add(bars, { scaleX: [0, 1], duration: 520, delay: stagger(180), ease: 'outQuart' })
        .add(finding, { opacity: [0, 1], y: [12, 0], duration: 600, ease: 'outQuart' }, '-=150')
        .add(evRow, { backgroundColor: ['rgba(59,130,246,0.32)', 'rgba(59,130,246,0.10)'], duration: 900, ease: 'outQuad' }, '-=200')
        .add(tower.querySelector('.evidence'), { borderLeftColor: ['#93c5fd', '#3b82f6'], duration: 900, ease: 'outQuad' }, '<<');
    });
  }
}

/* ---------- Films: loops play only while on screen; the main film plays on click ---------- */
const loops = [...document.querySelectorAll('video[data-autoplay]')];
if (!reduceMotion) {
  const vio = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else { v.pause(); }
    });
  }, { threshold: 0.35 });
  loops.forEach((v) => vio.observe(v));
} else {
  loops.forEach((v) => { v.controls = true; });
}

document.querySelectorAll('.film-main').forEach((fig) => {
  const v = fig.querySelector('video');
  const btn = fig.querySelector('.film-play');
  v.controls = false; // native controls appear once it plays
  btn?.addEventListener('click', () => { v.play(); });
  v.addEventListener('play', () => { fig.classList.add('is-playing'); v.controls = true; });
  v.addEventListener('pause', () => { if (!v.seeking) fig.classList.remove('is-playing'); });
});

// On narrow screens the grid scrolls sideways: open it on the latest months
const ghScroll = document.querySelector('.gh-scroll');
if (ghScroll) ghScroll.scrollLeft = ghScroll.scrollWidth;
