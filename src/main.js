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
let pageStarted = false;
const startPage = () => {
  if (pageStarted) return;
  pageStarted = true;
  if (reduceMotion) { all.forEach((el) => { el.style.opacity = 1; }); return; }
  // Hero: banner and avatar first, then the text block
  animate('.banner', { opacity: [0, 1], scale: [1.03, 1], filter: ['blur(6px)', 'blur(0px)'], duration: 1000, ease: 'outQuart' });
  animate('.hero-row', { opacity: [0, 1], y: [16, 0], duration: 800, delay: 180, ease: 'outQuart' });
  const io = new IntersectionObserver((entries) => {
    const batch = entries.filter((e) => e.isIntersecting).map((e) => e.target);
    if (!batch.length) return;
    batch.forEach((el) => io.unobserve(el));
    reveal(batch);
  }, { rootMargin: '0px 0px -8% 0px' });
  all.forEach((el) => io.observe(el));
};

/* ---------- Intro: the name is written by hand on black, then the page appears ----------
   Once per visit (the head script decides before the first paint). A click, key or scroll skips it. */
const introEl = document.getElementById('intro');
if (introEl && root.classList.contains('intro-on')) {
  const sigEl = introEl.querySelector('.sig');
  const paths = [...introEl.querySelectorAll('.sig path')];
  const dots = [...introEl.querySelectorAll('.sig circle')];
  const total = paths.reduce((a, p) => a + Number(p.dataset.len), 0);
  const WRITE_MS = 2300; // the pen's whole run, shared by length
  const WORD_GAP_X = 790; // strokes left of this are "Suhail", the rest "Fatani"
  lenis?.stop();

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    root.classList.remove('intro-on');
    introEl.remove();
    lenis?.start();
    try { sessionStorage.setItem('intro-seen', '1'); } catch (e) {}
  };

  const tl = createTimeline({ onComplete: finish });
  tl.add(sigEl, { opacity: [0, 1], duration: 300, ease: 'outQuad' }, 0);
  let t = 200;
  let firstWordEnd = 0;
  paths.forEach((p) => {
    const d = Math.max(70, (WRITE_MS * Number(p.dataset.len)) / total);
    tl.add(p, { strokeDashoffset: [1, 0], duration: d, ease: 'inOutSine' }, t);
    t += d + 24; // a short pen lift between strokes
    if (Number(p.dataset.x) < WORD_GAP_X) firstWordEnd = t;
  });
  // Dot each i once its word is written
  if (dots[0]) tl.add(dots[0], { scale: [0, 1], duration: 260, ease: 'outBack(2)' }, firstWordEnd);
  if (dots[1]) tl.add(dots[1], { scale: [0, 1], duration: 260, ease: 'outBack(2)' }, t);
  t += 260;

  // Hold, then the name lifts away and the black screen rises off the page
  const exitAt = t + 450;
  tl.add(sigEl, { opacity: [1, 0], y: [0, -14], scale: [1, 0.97], filter: ['blur(0px)', 'blur(8px)'], duration: 620, ease: 'inQuad' }, exitAt);
  tl.add(introEl, { y: ['0%', '-100%'], duration: 950, ease: 'inOutQuart', onBegin: startPage }, exitAt + 380);

  // Skip on any intent to move on
  const skip = () => {
    if (done) return;
    tl.pause();
    startPage();
    animate(introEl, { opacity: [1, 0], duration: 360, ease: 'outQuad', onComplete: finish });
  };
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => window.addEventListener(ev, skip, { once: true, passive: true }));
  setTimeout(() => { if (!done) skip(); }, 9000); // never leave someone stuck behind it
} else {
  startPage();
}

/* ---------- Rotating role, inside a Figma-style selection box ---------- */
const sel = document.querySelector('.selection');
if (sel && !reduceMotion) {
  const words = sel.dataset.words.split('|');
  const textEl = sel.querySelector('.selection-text');
  let i = 0;

  // Measure a word's width without showing it
  // Measure a word in a hidden copy, then take the copy out again: left in the page, a long word
  // in it would stick past the screen edge and make the whole page scroll sideways on phones.
  const widthOf = (w) => {
    const probe = textEl.cloneNode();
    Object.assign(probe.style, { position: 'absolute', left: '0', top: '0', visibility: 'hidden', whiteSpace: 'nowrap', width: 'auto' });
    probe.textContent = w;
    sel.appendChild(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    return width;
  };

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
  thumb.src = card.dataset.thumb || card.dataset.img;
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
