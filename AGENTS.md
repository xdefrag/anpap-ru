# AGENTS.md

## Project

Hugo site with a vendored copy of `hugo-book` in `themes/hugo-book`. Public repo, deployed from `master` to GitHub Pages:

- https://github.com/xdefrag/anpap-ru
- https://xdefrag.github.io/anpap-ru/

Build locally:

```bash
hugo server
hugo --minify
# clean rebuild:
hugo --cleanDestinationDir --minify
```

There is no test suite. Verification is a successful Hugo build plus checking generated pages/links.

## Content model

- Posts are flat: `content/posts/<slug>.md`. Do not add year/month folders.
- `slug` in front matter is the canonical URL key: `/posts/<slug>/`. Keep it stable.
- Keep `params.original_url` on every post: it powers the “Оригинал на Wayback Machine” link. The original WordPress domain is dead; do not replace it with the live domain.
- `categories` and `tags` are the author’s WordPress terms extracted from the archive. Do not invent, rename, or remove them in content. Display translations live in `data/names.yaml` (`categories`, `tags`), with the original label as fallback.
- 231 of 389 posts have author tags; empty `tags: []` is valid.
- `params.stage` and `params.status` are legacy metadata and are not rendered. Do not use them to build UI.
- Glossary links use `[текст](term:id)`. The id must exist in `data/glossary.yaml`; an unknown id aborts the build via `layouts/_markup/render-link.html`. Add the term to YAML first.
- `data/glossary.yaml` header comments are stale: they mention `data/canon.json` and the “Неореакционный канон”. `where` values are post slugs.
- `content/posts/_index.md` uses `cascade: bookHidden: true` to keep 389 posts out of the sidebar menu. Keep it.
- `content/pages/_index.md` has `build.render: false`; it is only a container for `/pages/...`. Do not re-add an “О блоге” page: it was intentionally removed. Site pages should stay free of translation-process/status/snapshot text.
- Russian typography is deliberate: «ё», «ёлочки», long dashes, no translator notes.
- Source fidelity is required: keep every original link, image, tag, and category. Do not paraphrase a linked phrase into plain text. Local images live in `static/images/original/`; BibleHub/BibleGateway links get hover previews via `data-bible-ref` and `static/js/bible-preview.js`.

## Layout and theme

- Do not edit `themes/hugo-book`; override in `layouts/` or `assets/`.
- The article row is a CSS grid with a fixed `8.5rem` date column in `assets/styles/custom.css`. Keep the fixed column; switching to auto-width flex makes titles jump.
- Sidebar category/tag lists are generated in `layouts/_partials/docs/inject/menu-after.html` (top 40 by count). Taxonomy index pages are `layouts/categories/*` and `layouts/tags/*`.
- `disablePathToLower = true`: taxonomy URLs preserve case (e.g. `/tags/Moldbug/`). Use taxonomy page permalinks rather than assuming lowercase.
- Reading time is Hugo’s built-in `.ReadingTime`, rendered under the H1 in `layouts/posts/single.html`. No plugin.
- Search is custom: `assets/search-data.json` + `assets/search.js` override the theme. Do not restore the theme’s minisearch search. Search content is truncated to 1500 chars to keep the index ~1 MB.
- Use `hugo.Data` in templates; `site.Data` is deprecated in Hugo 0.170.

## Deploy

- Push to `master`; `.github/workflows/hugo.yml` builds and deploys Pages with the Pages-provided base URL.
- `hugo.toml` keeps `baseURL = '/'` for local work. Do not hardcode `/anpap-ru/` in content or templates. Content links/images use root-relative paths (`/posts/...`, `/images/...`); `_markup/render-link.html` and `render-image.html` prepend `site.BaseURL` for GitHub Pages.
- `public/`, `resources/_gen/`, and `.hugo_build.lock` are ignored. Do not commit build output.
- `static/robots.txt` allows indexing because the site is public.
