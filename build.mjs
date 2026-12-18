// Build step: run `npm run build` after editing src/main.js or the icon list.
// 1. Bundles src/main.js (+ only the parts of anime.js and Lenis it uses) into js/main.js
// 2. Writes the icon sprite into index.html between the sprite markers
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import * as si from 'simple-icons';

await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2020',
  outfile: 'js/main.js',
  legalComments: 'none',
});

// UI icons (Lucide, stroke) and brand icons (Simple Icons, fill)
const lucide = ['house', 'folder-open', 'briefcase', 'file-text', 'mail', 'sun', 'moon', 'clapperboard', 'play', 'git-pull-request', 'bot', 'layers', 'search-check',
  'arrow-right', 'arrow-up-right', 'graduation-cap', 'map-pin', 'award'];
const brands = { figma: si.siFigma, claude: si.siClaude, github: si.siGithub, html5: si.siHtml5, css: si.siCss, google: si.siGoogle };

const inner = (svg) => svg.replace(/<!--[\s\S]*?-->/g, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').trim();

let symbols = lucide.map((name) => {
  const svg = readFileSync(`node_modules/lucide-static/icons/${name}.svg`, 'utf8');
  return `<symbol id="i-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${inner(svg)}</symbol>`;
});
for (const [name, icon] of Object.entries(brands)) {
  symbols.push(`<symbol id="b-${name}" viewBox="0 0 24 24" fill="currentColor"><path d="${icon.path}"/></symbol>`);
}
// LinkedIn is not in Simple Icons; a plain "in" mark drawn here
symbols.push('<symbol id="b-linkedin" viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4v11H3zm6.5 0h3.8v1.5h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1v5.46h-4v-4.84c0-1.16-.02-2.64-1.6-2.64-1.62 0-1.86 1.26-1.86 2.56v4.92h-4z"/></symbol>');

const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${symbols.join('')}</svg>`;

// GitHub contributions grid, drawn as SVG from data/github.json (refresh it with scripts/github.sh)
const gh = JSON.parse(readFileSync('data/github.json', 'utf8'));
const CELL = 11, GAP = 3, STEP = CELL + GAP, LEFT = 32, TOP = 20;
const first = new Date(gh.days[0][0] + 'T00:00:00Z');
const offset = first.getUTCDay(); // grid columns start on Sunday
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
let rects = '', labels = '', lastMonth = -1;
gh.days.forEach(([date, count, level], i) => {
  const n = i + offset, col = Math.floor(n / 7), row = n % 7;
  const d = new Date(date + 'T00:00:00Z');
  rects += `<rect x="${LEFT + col * STEP}" y="${TOP + row * STEP}" width="${CELL}" height="${CELL}" rx="2" class="gh-l${level}" data-c="${col}"><title>${count} on ${months[d.getUTCMonth()]} ${d.getUTCDate()}</title></rect>`;
  if (row === 0 || i === 0) {
    const m = d.getUTCMonth();
    if (m !== lastMonth && col < 52) { labels += `<text x="${LEFT + col * STEP}" y="12">${months[m]}</text>`; lastMonth = m; }
  }
});
labels += ['Mon', 'Wed', 'Fri'].map((t, k) => `<text x="0" y="${TOP + (1 + k * 2) * STEP + 9}">${t}</text>`).join('');
const cols = Math.ceil((gh.days.length + offset) / 7);
const W = LEFT + cols * STEP, H = TOP + 7 * STEP;
const activeDays = gh.days.filter((d) => d[1] > 0).length;
const ghSvg = `<svg class="gh-grid" viewBox="0 0 ${W} ${H}" role="img" aria-label="${gh.total.toLocaleString('en')} GitHub contributions in the last year">${labels}${rects}</svg>`;
const fmt = (n) => n.toLocaleString('en');
const ghBlock = `
        <div class="gh-stats">
          <div><span class="gh-num" data-count="${gh.total}">${fmt(gh.total)}</span><span class="gh-label">Contributions in the last year</span></div>
          <div><span class="gh-num" data-count="${gh.prs}">${fmt(gh.prs)}</span><span class="gh-label">Pull requests opened</span></div>
          <div><span class="gh-num" data-count="${gh.merged}">${fmt(gh.merged)}</span><span class="gh-label">Pull requests merged</span></div>
          <div><span class="gh-num" data-count="${activeDays}">${fmt(activeDays)}</span><span class="gh-label">Active days</span></div>
        </div>
        <div class="gh-card">
          <div class="gh-scroll">${ghSvg}</div>
          <div class="gh-legend">Less <i class="gh-l0"></i><i class="gh-l1"></i><i class="gh-l2"></i><i class="gh-l3"></i><i class="gh-l4"></i> More</div>
        </div>`;

// Intro: his handwritten name, as strokes in writing order (from data/signature.json)
const sig = JSON.parse(readFileSync('data/signature.json', 'utf8'));
const sigPaths = sig.strokes.map((t) => `<path d="${t.d}" pathLength="1" data-len="${t.len}" data-x="${t.x}"/>`).join('');
const sigDots = sig.dots.map((c) => `<circle cx="${c.x}" cy="${c.y}" r="${c.r}"/>`).join('');
const introSvg = `<svg class="sig" viewBox="0 0 ${sig.w} ${sig.h}" role="img" aria-label="Suhail Fatani, handwritten"><g fill="none" stroke="#fff" stroke-width="${sig.stroke}" stroke-linecap="round" stroke-linejoin="round">${sigPaths}</g><g fill="#fff">${sigDots}</g></svg>`;

// Version the CSS and JS links by their content, so a visitor gets the new files right after a push
import { createHash } from 'node:crypto';
const ver = (f) => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 10);
const cssV = ver('css/site.css'), jsV = ver('js/main.js'), avatarV = ver('assets/avatar.jpg');

const html = readFileSync('index.html', 'utf8');
const out = html
  .replace(/<!--sprite:start-->[\s\S]*?<!--sprite:end-->/, `<!--sprite:start-->${sprite}<!--sprite:end-->`)
  .replace(/<!--gh:start-->[\s\S]*?<!--gh:end-->/, `<!--gh:start-->${ghBlock}\n        <!--gh:end-->`)
  .replace(/<!--intro:start-->[\s\S]*?<!--intro:end-->/, `<!--intro:start-->${introSvg}<!--intro:end-->`)
  .replace(/href="css\/site\.css(\?v=[^"]*)?"/, `href="css/site.css?v=${cssV}"`)
  .replace(/src="js\/main\.js(\?v=[^"]*)?"/, `src="js/main.js?v=${jsV}"`)
  .replace(/src="assets\/avatar\.jpg(\?v=[^"]*)?"/g, `src="assets/avatar.jpg?v=${avatarV}"`);
writeFileSync('index.html', out);
console.log(`built js/main.js, icon sprite, GitHub grid (${gh.total} contributions, ${activeDays} active days)`);
