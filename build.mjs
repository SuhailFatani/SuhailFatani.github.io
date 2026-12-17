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
const lucide = ['house', 'folder-open', 'briefcase', 'file-text', 'mail', 'sun', 'moon',
  'arrow-right', 'arrow-up-right', 'graduation-cap', 'map-pin', 'award'];
const brands = { figma: si.siFigma, claude: si.siClaude, github: si.siGithub, html5: si.siHtml5, css: si.siCss };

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
const html = readFileSync('index.html', 'utf8');
const out = html.replace(/<!--sprite:start-->[\s\S]*?<!--sprite:end-->/, `<!--sprite:start-->${sprite}<!--sprite:end-->`);
writeFileSync('index.html', out);
console.log('built js/main.js and icon sprite');
