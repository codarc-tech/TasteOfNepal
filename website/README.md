# Taste Of Nepal Agro Foods And Packing Pvt. Ltd. — website

Static, bilingual (English + नेपाली) company website. Plain HTML + CSS + vanilla JS. **No backend, no database, no CMS, no API keys, no npm packages, nothing that can expire.**
Made by [CODARC](https://codarc.com.np).

```
website/
  site.config.json   ← ALL text, products, contact details (English + Nepali side by side)
  build.js           ← node build.js  → writes the finished site into dist/
  serve.js           ← node serve.js  → preview at http://localhost:4000
  src/               ← css, js, fonts (self-hosted)
  images/            ← optimised web photos (made from ../images by tools/)
  brand/             ← logo, favicons, social image (made from ../images/logo.jpeg)
  lib/               ← page templates + config checker
  tools/             ← image / logo / font helpers (macOS sips + Node only)
  dist/              ← THE FINISHED SITE (this is what you upload)
  IMAGE-PLAN.md · PLACEHOLDERS.md · CLIENT-HANDOVER.md
```

Needs only **Node 18+** (built and tested on Node 22). Nothing to install.

## Build and preview

```bash
node build.js
```
```bash
node serve.js
```

Open <http://localhost:4000> (English) and <http://localhost:4000/ne/> (Nepali). You can also just **double-click `dist/index.html`**: all paths are relative, so it works from a folder, a USB stick or any sub-folder. (Firefox may show system fonts for the Nepali pages when opened from disk; Chrome/Safari and every web host are fine.)

`node build.js`:
* checks the config and prints friendly errors (missing photo, bad phone/WhatsApp/email/link, empty English or Nepali text, duplicate ids…) and **stops without writing anything** if something is wrong;
* lists every `[[PLACEHOLDER: …]]` still open and prints **"Do NOT deliver while placeholders remain"**;
* `node build.js --strict` exits with code 2 if placeholders remain (use as a last gate before delivery).

## Edit content (`site.config.json`)

Every text is `{ "en": "…", "ne": "…" }` — always fill both. Keys starting with `_` are notes.

| To change… | Edit |
|---|---|
| Phone / WhatsApp / email / address / hours / social links | `contact` |
| Company name, tagline, certificates, website address | `site` |
| Home, About, Products, Gallery, Wholesale, Contact page text | `home`, `about`, `productsPage`, `galleryPage`, `wholesale`, `contactPage` |
| Buttons, labels, WhatsApp pre-filled messages | `ui` |
| Page titles + descriptions for Google | `seo` |
| Product list | `products` (and `categories`) |
| Gallery | `gallery` |

* **WhatsApp number** = country code + number, digits only: `9779812345678`. The build refuses numbers without `977`.
* **Phone** may have spaces/dashes: `061-520000`, `+977 9812345678`.
* **Unknown value?** Write `[[PLACEHOLDER: what is needed]]`. It is listed at every build and the draft is marked `noindex`.
* **Google Map:** Google Maps → the place → Share → *Embed a map* → *Copy HTML* → paste the whole `<iframe …>` into `contact.map.embedUrl`. No API key. It loads lazily and only online; offline a styled fallback card is shown.

### Add or change a product

Copy an entry in `products`, change `id` (lowercase, dashes), `category` (one of `categories`), names, description, `packSize`, `price`, and `images`. The category filter on the Products page builds itself from the categories that really have products. `featured: true` puts it on the home page (first 3). Price/pack size left as a placeholder or `""` show "Contact us for price". Switch an item off with `"enabled": false`.

### Add a photo

1. Put the original in `../images/` (never edit originals).
2. Add a line to the `MANIFEST` list in `tools/optimize-images.js` (`['slug', 'File.jpeg', {}]`; add `{ cropH: 515 }` to cut a phone watermark off the bottom).
3. `node tools/optimize-images.js` → makes `images/slug-1200.jpg` (+ `-600.jpg` thumbnail), under 300 KB, metadata stripped. (macOS `sips` only, nothing to install. On Windows/Linux, export 1200 px wide JPGs by hand with those names.)
4. Use `"id": "slug"` in `products` / `gallery`, with `alt` text in both languages. Then `node build.js`.

Only photos referenced by enabled items are copied to `dist/`.

### Logo and icons

`node tools/make-brand-assets.js` rebuilds `brand/` from `../images/logo.jpeg` (green + cream transparent seal, favicon.ico, 32/192/512 icons, Apple touch icon, 1200×630 social image). To use a new logo: replace the file, re-run, rebuild.

### Fonts

Self-hosted in `src/fonts` → `dist/fonts` (works offline, no CDN): Inter (body), Fraunces (headings), Noto Sans Devanagari (Nepali). All SIL Open Font License 1.1 (free for commercial use; keep this notice). The Devanagari font is only downloaded on Nepali pages.

## SEO included

Per-page title/description in both languages, canonical, `hreflang` en / ne / x-default, Open Graph + Twitter tags, JSON-LD (Organization + LocalBusiness with verified data only), `sitemap.xml`, `robots.txt`, favicon set, web manifest, friendly `404.html`. Canonical/OG/sitemap need `site.url`; draft builds are `noindex` and `robots.txt` disallows everything until no placeholders are left.

## Deploy (free hosting)

First: `node build.js --strict` must say "No placeholders left". Then upload the **contents of `dist/`**.

**Netlify (drag and drop)** — go to app.netlify.com/drop, drag the `dist` folder in. Later: Domain settings → add the custom domain; HTTPS is automatic. `_headers` (cache/security) and `404.html` are picked up automatically.

**Cloudflare Pages** — Workers & Pages → Create → Pages → *Upload assets*, drag `dist`. Add the custom domain in the project; HTTPS automatic. (Or connect a Git repo with build command `node build.js` and output folder `dist`.)

**GitHub Pages** — put the project in a repo; either commit the `dist/` contents to a branch (e.g. `gh-pages`) or use a workflow running `node build.js` and publishing `dist`. For a *project* site (`user.github.io/repo/`) set `site.basePath` to `/repo` (only affects 404.html; everything else is relative). A custom domain needs a `CNAME` file in the site root: put it in a folder `static/` next to `build.js` and every build copies it into `dist/`.

After the domain is confirmed, put it in `site.url` and rebuild (so canonical links, sitemap and sharing images use it), then submit `https://yourdomain/sitemap.xml` in Google Search Console.

## Costs / running

Hosting on the above is free. **The domain name renews yearly** (the only recurring cost, paid to the domain seller). There is no server, database or key that can expire.

## Folder tools (reference)

| Command | What it does |
|---|---|
| `node tools/optimize-images.js` | Rebuilds `images/` from `../images/` (crop watermark, resize, JPEG q70, strip metadata) |
| `node tools/make-brand-assets.js` | Rebuilds `brand/` from the logo |
| `node tools/ttf2woff2.js in.ttf out.woff2` | Converts a font to WOFF2 (Node only) |

<!-- Website by CODARC - https://codarc.com.np -->
