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
