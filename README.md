# Suhail Fatani — portfolio

Plain static site: HTML + one CSS file. No build step, free to host.

## Structure

```
index.html            Home: hero, selected work, about, contact
work/project-1.html   Case study template (copy it per project)
css/site.css          All styles; design tokens at the top
assets/               Images: assets/<project>/cover.png, etc.
.nojekyll             Tells GitHub Pages to serve files as they are
```

## Add a project

1. Copy `work/project-1.html` to `work/<project-name>.html` and fill it in.
2. Put its images in `assets/<project-name>/`.
3. In `index.html`, point one `.work-card` at the new page and replace `<div class="slot">…</div>` with `<img src="assets/<project-name>/cover.png" alt="…">`.

## Hosting (zero cost)

GitHub Pages, from the repo `SuhailFatani.github.io` → https://suhailfatani.github.io

```bash
gh repo create SuhailFatani.github.io --public --source=. --push
```

Every later `git push` updates the live site within about a minute.

## Custom domain (optional, paid)

1. Buy the domain (e.g. at Cloudflare Registrar).
2. Add a `CNAME` file in this folder containing the domain, e.g. `suhailfatani.com`.
3. At the registrar's DNS: four `A` records for `@` → 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153, and a `CNAME` for `www` → `suhailfatani.github.io`.
4. In the repo's Settings → Pages, tick "Enforce HTTPS".
