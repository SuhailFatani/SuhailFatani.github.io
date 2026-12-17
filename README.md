# Suhail Fatani — portfolio

Static one-page site. No framework; deploys free on GitHub Pages.

## Files

```
index.html     All content (hero, projects, experience, education, tools, contact)
css/site.css   All styles; tokens at the top, dark and light themes
src/main.js    Motion source: anime.js (reveal, rotating role, banner cursor) + Lenis smooth scroll
js/main.js     Built bundle of src/main.js (generated, do not edit)
fonts/         Self-hosted Inter 400/500 and Instrument Serif italic
assets/        CV PDF, photo, project images
build.mjs      Bundles the JS (only the anime.js parts used) and writes the icon sprite into index.html
```

## Edit

- Text: edit `index.html` directly.
- Motion: edit `src/main.js`, then `npm install` (once) and `npm run build`.
- Your photo: put `assets/avatar.jpg` (square, 256×256) and swap the `.avatar` div for the `<img>` noted in index.html.

## Tower sample page (`tower/`)

`tower/` is compiled output only: a run page (`index.html`) and an agent-components stage (`showcase.html`), built from Nua Design System v3 components and the
design system's own synthetic examples. Its source lives outside this repo, in `../tower-island/`
(the design system is private to Nua, so its source never goes into this public repo).
Rebuild it with `cd ../tower-island && npm run build`.

## Certificates

Put each image in `assets/certs/` and add `data-img="assets/certs/<name>.jpg"` to its `.cert` button.

## Refresh GitHub numbers

`bash scripts/github.sh && npm run build`

## Performance

6 requests, ~110 KB compressed in total: HTML, one CSS, one JS bundle (~27 KB gz), three font files.
No layout shift; motion is paused when off screen and turned off for people who prefer reduced motion.

## Hosting (zero cost)

GitHub Pages, from the repo `SuhailFatani.github.io` → https://suhailfatani.github.io

```bash
gh repo create SuhailFatani.github.io --public --source=. --push
```

## Custom domain (optional, paid)

1. Buy the domain (e.g. at Cloudflare Registrar).
2. Add a `CNAME` file in this folder containing the domain, e.g. `suhailfatani.com`.
3. At the registrar's DNS: four `A` records for `@` → 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153, and a `CNAME` for `www` → `suhailfatani.github.io`.
4. In the repo's Settings → Pages, tick "Enforce HTTPS".
