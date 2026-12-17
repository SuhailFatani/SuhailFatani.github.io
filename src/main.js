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
/* Theme switch, as Nua Design System v3 does it: the new theme opens as a circle from the click,
   320ms on --ease-grow, with the View Transitions API. Every other transition is held meanwhile,
   so colors swap at once inside the circle. Reduced motion, or no view transitions: a plain switch. */
let lastPointer = null;
themeBtn?.addEventListener('pointerdown', (e) => { lastPointer = { x: e.clientX, y: e.clientY, at: performance.now() }; });
const holdTransitions = () => {
  const style = document.createElement('style');
  style.textContent = '*,*::before,*::after{transition:none!important}';
  document.head.appendChild(style);
  return () => style.remove();
};
const syncFrame = (t) => {
  try { document.querySelector('.tower-frame iframe')?.contentDocument?.documentElement.classList.toggle('dark', t !== 'light'); } catch (e) {}
};
themeBtn?.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const apply = () => { setTheme(next); syncFrame(next); };
  if (typeof document.startViewTransition !== 'function' || reduceMotion) {
    const release = holdTransitions();
    apply();
    getComputedStyle(document.body).getPropertyValue('color');
    requestAnimationFrame(release);
    return;
  }
  const box = themeBtn.getBoundingClientRect();
  const p = lastPointer && performance.now() - lastPointer.at < 1000
    ? lastPointer : { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  // The circle ends at the farthest corner, so it covers the whole screen
  const r = Math.hypot(Math.max(p.x, innerWidth - p.x), Math.max(p.y, innerHeight - p.y));
  root.style.setProperty('--reveal-x', `${p.x}px`);
  root.style.setProperty('--reveal-y', `${p.y}px`);
  root.style.setProperty('--reveal-r', `${r}px`);
  root.setAttribute('data-theme-reveal', '');
  const release = holdTransitions();
  const t = document.startViewTransition(apply);
  t.finished.finally(() => {
    release();
    root.removeAttribute('data-theme-reveal');
    ['--reveal-x', '--reveal-y', '--reveal-r'].forEach((n) => root.style.removeProperty(n));
  });
});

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

}

/* ---------- Films: they play only while on screen ---------- */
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

// On narrow screens the grid scrolls sideways: open it on the latest months
const ghScroll = document.querySelector('.gh-scroll');
if (ghScroll) ghScroll.scrollLeft = ghScroll.scrollWidth;

/* ---------- Tower frame: grows to the height of the page inside it. The design system is made for
   wide screens, so below 760 the page renders at 760 and is scaled down to fit, like a preview. ---------- */
const towerFrame = document.querySelector('.tower-frame iframe');
const towerBox = document.querySelector('.tower-frame');
const BASE_W = 760;
let towerH = 640;
const fitTower = () => {
  if (!towerFrame) return;
  const w = towerBox.clientWidth;
  const k = w < BASE_W ? w / BASE_W : 1;
  towerFrame.style.width = k < 1 ? `${BASE_W}px` : '100%';
  towerFrame.style.transform = k < 1 ? `scale(${k})` : '';
  towerFrame.style.height = `${towerH}px`;
  towerBox.style.height = k < 1 ? `${Math.ceil(towerH * k)}px` : '';
};
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || !towerFrame || e.source !== towerFrame.contentWindow) return;
  const h = Number(e.data?.towerHeight);
  if (h > 200) { towerH = Math.min(h, 1400); fitTower(); }
});
window.addEventListener('resize', fitTower);
fitTower();

/* ---------- Load heavy things only when the visitor gets near them ---------- */
const nearLoader = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    if (el.dataset.src) { el.src = el.dataset.src; delete el.dataset.src; }
    if (el.dataset.poster) { el.poster = el.dataset.poster; delete el.dataset.poster; }
    nearLoader.unobserve(el);
  });
}, { rootMargin: '600px 0px' });
document.querySelectorAll('iframe[data-src], video[data-poster]').forEach((el) => nearLoader.observe(el));

/* ---------- Certificates: a card with an image opens it large ---------- */
const certViewer = document.querySelector('.cert-viewer');
document.querySelectorAll('.cert[data-img]').forEach((card) => {
  const thumb = document.createElement('img');
  thumb.className = 'cert-thumb';
  thumb.src = card.dataset.img;
  thumb.alt = '';
  thumb.loading = 'lazy';
  card.prepend(thumb);
  card.addEventListener('click', () => {
    const img = certViewer.querySelector('img') || certViewer.appendChild(document.createElement('img'));
    img.src = card.dataset.img;
    img.alt = card.dataset.title;
    certViewer.showModal();
  });
});
certViewer?.addEventListener('click', (e) => { if (e.target === certViewer) certViewer.close(); });
