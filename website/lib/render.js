'use strict';
// Turns site.config.json into finished HTML pages (English at the root, Nepali under /ne/).
// Website by CODARC - https://codarc.com.np
const fs = require('fs');
const path = require('path');
const { icon, sprite } = require('./icons');
const C = require('./config');
const { jpegSize } = require('../tools/lib/imgio');

const PAGES = [
  { id: 'home', file: 'index.html', nav: 'home' },
  { id: 'about', file: 'about.html', nav: 'about' },
  { id: 'products', file: 'products.html', nav: 'products' },
  { id: 'gallery', file: 'gallery.html', nav: 'gallery' },
  { id: 'wholesale', file: 'wholesale.html', nav: 'wholesale' },
  { id: 'contact', file: 'contact.html', nav: 'contact' },
];
const LANGS = ['en', 'ne'];
const OTHER = { en: 'ne', ne: 'en' };

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
const paragraphs = (s) => String(s).split(/\n\s*\n/).map((p) => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');

function create(cfg, opts) {
  const root = opts.root;
  const siteUrl = C.cleanUrl(cfg.site.url) ? C.cleanUrl(cfg.site.url).replace(/\/+$/, '') : null;
  const draft = opts.placeholderCount > 0;
  const year = new Date().getFullYear();
  const basePath = (cfg.site.basePath || '').replace(/\/+$/, '');

  const phone = C.cleanPhone(cfg.contact.phone);
  const wa = C.cleanWhatsApp(cfg.contact.whatsapp);
  const email = C.cleanEmail(cfg.contact.email);
  const social = Object.entries(cfg.contact.social || {}).filter(([k, v]) => !k.startsWith('_') && C.cleanUrl(v));
  const mapEmbedRaw = C.cleanUrl(cfg.contact.map.embedUrl);
  const mapQuery = cfg.contact.address.mapQuery;

  // ---- image info (cached) ----
  const infoCache = {};
  function imgInfo(id) {
    if (infoCache[id]) return infoCache[id];
    const files = [];
    for (const suffix of ['-600', '-1200']) {
      const f = path.join(root, 'images', id + suffix + '.jpg');
      if (fs.existsSync(f)) { const s = jpegSize(fs.readFileSync(f)); files.push({ name: id + suffix + '.jpg', w: s.width, h: s.height }); }
    }
    // when the photo is narrower than 600px the -1200 file is the only one (same width) - drop duplicates
    const uniq = files.filter((f, i) => files.findIndex((g) => g.w === f.w) === i);
    const largest = uniq[uniq.length - 1];
    return (infoCache[id] = { files: uniq, largest, w: largest.w, h: largest.h });
  }

  function forLang(lang) {
    const other = OTHER[lang];
    const prefix = lang === 'en' ? '' : '../'; // path from the page to the site root
    const t = (obj) => {
      if (!obj || obj[lang] == null) throw new Error('Missing text for language "' + lang + '"');
      return obj[lang];
    };
    const ui = (k) => {
      const v = cfg.ui[k];
      if (!v) throw new Error('Missing ui text: ' + k);
      return t(v);
    };
    const navLabel = (k) => t(cfg.ui.nav[k]);

    const waUrl = (text) => `https://wa.me/${wa || ''}${text ? '?text=' + encodeURIComponent(text) : ''}`;
    const telUrl = phone ? `tel:${phone}` : null;
    const mailUrl = (subject, body) => `mailto:${email || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const directionsUrl = C.cleanUrl(cfg.contact.map.directionsUrl) || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`;
    const mapEmbed = mapEmbedRaw ? C.extractIframeSrc(mapEmbedRaw) : `https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&hl=${lang}&output=embed`;
    const mapOpen = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
    const waDisplay = wa ? (wa.startsWith('977') ? '+977 ' + wa.slice(3) : '+' + wa) : null;

    const pageHref = (p) => PAGES.find((x) => x.id === p).file;
    const otherHref = (p) => (lang === 'en' ? 'ne/' : '../') + pageHref(p);
    const absUrl = (l, file) => (siteUrl ? `${siteUrl}/${l === 'ne' ? 'ne/' : ''}${file === 'index.html' ? '' : file}` : null);

    // ---------- small components ----------
    const picture = (id, alt, o = {}) => {
      const i = imgInfo(id);
      const set = i.files.length > 1 ? ` srcset="${i.files.map((f) => `${prefix}img/${f.name} ${f.w}w`).join(', ')}" sizes="${o.sizes || '100vw'}"` : '';
      const load = o.eager ? ' fetchpriority="high" decoding="async"' : ' loading="lazy" decoding="async"';
      return `<img${o.cls ? ` class="${o.cls}"` : ''} src="${prefix}img/${i.largest.name}"${set} width="${i.w}" height="${i.h}" alt="${esc(alt)}"${load}>`;
    };

    const btnWA = (text, label, cls = '') => `<a class="btn btn--wa ${cls}" href="${esc(waUrl(text))}" target="_blank" rel="noopener">${icon('whatsapp')}<span>${esc(label)}</span></a>`;
    const btnCall = (cls = '', label) => (telUrl ? `<a class="btn btn--line ${cls}" href="${esc(telUrl)}">${icon('phone')}<span>${esc(label || ui('call'))}</span></a>` : '');
    const btnMail = (subject, body, cls = '') => (email ? `<a class="btn btn--line ${cls}" href="${esc(mailUrl(subject, body))}">${icon('mail')}<span>${esc(ui('emailUs'))}</span></a>` : '');
    const btnDir = (cls = '') => `<a class="btn btn--line ${cls}" href="${esc(directionsUrl)}" target="_blank" rel="noopener">${icon('nav')}<span>${esc(ui('getDirections'))}</span></a>`;

    const catName = (id) => t(cfg.categories.find((c) => c.id === id).name);
    const products = cfg.products.filter((p) => p.enabled !== false);
    const usedCats = cfg.categories.filter((c) => products.some((p) => p.category === c.id));

    function productCard(p, mode) {
      const name = t(p.name);
      const alt = p.name[other];
      const size = C.cleanText(p.packSize);
      const price = C.cleanText(p.price);
      const meta = [
        size ? `<li><span class="meta__k">${esc(ui('packSize'))}</span><span class="meta__v">${esc(size)}</span></li>` : '',
        `<li class="meta__price">${price ? `<span class="meta__k">${esc(ui('price'))}</span><span class="meta__v">${esc(price)}</span>` : `<span class="meta__ask">${esc(ui('contactForPrice'))}</span>`}</li>`,
      ].join('');
      const image = picture(p.images[0].id, t(p.images[0].alt), { sizes: '(min-width: 900px) 360px, (min-width: 600px) 45vw, 92vw' });
      const media = mode === 'page'
        ? `<button type="button" class="p-card__media" data-modal="m-${p.id}" aria-label="${esc(ui('viewDetails') + ': ' + name)}">${image}<span class="p-card__zoom">${icon('arrow')}</span></button>`
        : `<a class="p-card__media" href="${pageHref('products')}#${p.id}" aria-label="${esc(ui('viewDetails') + ': ' + name)}">${image}<span class="p-card__zoom">${icon('arrow')}</span></a>`;
      return `<li class="p-card reveal" id="${p.id}" data-cat="${p.category}">
  <article>
    ${media}
    <div class="p-card__body">
      <p class="chip">${esc(catName(p.category))}</p>
      <h3 class="p-card__name">${esc(name)}</h3>
      <p class="p-card__alt" lang="${other}">${esc(alt)}</p>
      <p class="p-card__desc">${esc(t(p.description))}</p>
      <ul class="meta">${meta}</ul>
      <div class="p-card__actions">
        ${btnWA(fmt(ui('waProduct'), { product: name }), ui('askWhatsApp'), 'btn--sm')}
        ${mode === 'page' ? `<button type="button" class="btn btn--ghost btn--sm" data-modal="m-${p.id}">${esc(ui('viewDetails'))}</button>` : ''}
      </div>
    </div>
  </article>
</li>`;
    }

    function productModal(p) {
      const name = t(p.name);
      const size = C.cleanText(p.packSize);
      const price = C.cleanText(p.price);
      return `<dialog class="modal" id="m-${p.id}" aria-labelledby="m-${p.id}-t">
  <div class="modal__panel">
    <button type="button" class="modal__close" data-close aria-label="${esc(ui('close'))}">${icon('x')}</button>
    <div class="modal__media">${p.images.map((im) => `<div class="modal__slide">${picture(im.id, t(im.alt), { sizes: '(min-width: 800px) 420px, 90vw' })}</div>`).join('')}</div>
    <div class="modal__body">
      <p class="chip">${esc(catName(p.category))}</p>
      <h2 id="m-${p.id}-t" class="modal__title">${esc(name)}</h2>
      <p class="p-card__alt" lang="${other}">${esc(p.name[other])}</p>
      <p>${esc(t(p.description))}</p>
      <dl class="facts">
        ${size ? `<div><dt>${esc(ui('packSize'))}</dt><dd>${esc(size)}</dd></div>` : ''}
        <div><dt>${esc(ui('price'))}</dt><dd>${price ? esc(price) : esc(ui('contactForPrice'))}</dd></div>
      </dl>
      <div class="modal__actions">${btnWA(fmt(ui('waProduct'), { product: name }), ui('askWhatsApp'))}${btnCall()}</div>
    </div>
  </div>
</dialog>`;
    }

    const reveal = (i = 0) => `reveal" style="--d:${Math.min(i, 6) * 70}ms`;

    // ---------- chrome ----------
    function header(page) {
      const nav = PAGES.map((p) => `<li><a href="${p.file}"${p.nav === page.nav ? ' aria-current="page"' : ''}>${esc(navLabel(p.nav))}</a></li>`).join('');
      return `<header class="site-header" data-header>
  <div class="wrap header__bar">
    <a class="brand" href="index.html" aria-label="${esc(t(cfg.site.brandName) + ' - ' + navLabel('home'))}">
      <img class="brand__seal" src="${prefix}img/logo-seal.png" width="52" height="52" alt="" decoding="async">
      <span class="brand__text"><span class="brand__name">${esc(t(cfg.site.brandName))}</span><span class="brand__sub">${esc(t(cfg.site.brandSub))}</span></span>
    </a>
    <nav class="nav" id="site-nav" aria-label="${esc(ui('mainNav'))}">
      <ul>${nav}</ul>
    </nav>
    <div class="header__actions">
      <a class="lang-switch" href="${otherHref(page.id)}" hreflang="${other}" lang="${other}" title="${esc(ui('switchTitle'))}" aria-label="${esc(ui('switchTitle'))}">${icon('globe')}<span>${esc(ui('switchLabel'))}</span></a>
      <a class="btn btn--wa btn--sm header__wa" href="${esc(waUrl(ui('waGeneral')))}" target="_blank" rel="noopener">${icon('whatsapp')}<span>${esc(ui('whatsapp'))}</span></a>
      <button type="button" class="burger" data-burger aria-expanded="false" aria-controls="site-nav" aria-label="${esc(ui('menu'))}">${icon('menu', 'burger__open')}${icon('x', 'burger__close')}</button>
    </div>
  </div>
</header>`;
    }

    function footer() {
      const links = PAGES.map((p) => `<li><a href="${p.file}">${esc(navLabel(p.nav))}</a></li>`).join('');
      const socials = social.map(([k, v]) => `<li><a href="${esc(v)}" target="_blank" rel="noopener me" aria-label="${esc(k.charAt(0).toUpperCase() + k.slice(1))}">${icon(k)}</a></li>`).join('');
      const street = C.cleanText(cfg.contact.address.street[lang]);
      return `<footer class="site-footer">
  <div class="wrap footer__grid">
    <div class="footer__about">
      <img class="footer__seal" src="${prefix}img/logo-seal-cream.png" width="88" height="88" alt="${esc(t(cfg.site.logo.alt))}" loading="lazy" decoding="async">
      <p class="footer__name">${esc(t(cfg.site.legalName))}</p>
      <p class="footer__muted">${esc(t(cfg.site.registrationLine))}</p>
    </div>
    <div>
      <h2 class="footer__h">${esc(ui('explore'))}</h2>
      <ul class="footer__list">${links}</ul>
    </div>
    <div>
      <h2 class="footer__h">${esc(ui('contactHeading'))}</h2>
      <address class="footer__list footer__address">
        <span>${esc(t(cfg.contact.address.registered))}</span>
        ${street ? `<span>${esc(street)}</span>` : ''}
        ${phone ? `<a href="${esc(telUrl)}">${esc(String(cfg.contact.phone).trim())}</a>` : ''}
        ${email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}
        <a href="${esc(waUrl(ui('waGeneral')))}" target="_blank" rel="noopener">${esc(ui('whatsapp'))}${waDisplay ? ' · ' + esc(waDisplay) : ''}</a>
      </address>
    </div>
    ${socials ? `<div><h2 class="footer__h">${esc(ui('follow'))}</h2><ul class="social">${socials}</ul></div>` : ''}
  </div>
  <div class="footer__bottom">
    <div class="wrap footer__bottom-in">
      <p>&copy; ${year} ${esc(t(cfg.site.legalName))} ${esc(ui('rights'))}</p>
      <!-- Website by CODARC - https://codarc.com.np -->
      <p><a href="https://codarc.com.np" target="_blank" rel="noopener">${esc(ui('websiteBy'))}</a></p>
    </div>
  </div>
</footer>`;
    }

    function stickyBar() {
      const items = [];
      if (telUrl) items.push(`<a href="${esc(telUrl)}">${icon('phone')}<span>${esc(ui('callShort'))}</span></a>`);
      items.push(`<a class="is-wa" href="${esc(waUrl(ui('waGeneral')))}" target="_blank" rel="noopener">${icon('whatsapp')}<span>${esc(ui('whatsapp'))}</span></a>`);
      items.push(`<a href="${esc(directionsUrl)}" target="_blank" rel="noopener">${icon('nav')}<span>${esc(ui('directions'))}</span></a>`);
      return `<nav class="sticky-bar" aria-label="${esc(ui('contactHeading'))}" style="--n:${items.length}">${items.join('')}</nav>
<a class="wa-float" href="${esc(waUrl(ui('waGeneral')))}" target="_blank" rel="noopener" aria-label="${esc(ui('chatWhatsApp'))}">${icon('whatsapp')}<span>${esc(ui('chatWhatsApp'))}</span></a>`;
    }

    // ---------- <head> ----------
    function jsonLd() {
      const orgId = (siteUrl ? siteUrl + '/' : '') + '#organization';
      const address = {
        '@type': 'PostalAddress',
        streetAddress: cfg.contact.address.registered.en.replace(/, Nepal$/, ''),
        addressLocality: 'Pokhara',
        addressCountry: 'NP',
      };
      const common = {
        name: cfg.site.legalName.en,
        alternateName: [cfg.site.brandName.en, cfg.site.legalName.ne],
        description: cfg.site.metaDescriptionShort.en,
        address,
      };
      if (siteUrl) { common.url = siteUrl + '/'; common.logo = siteUrl + '/img/logo-seal.png'; common.image = siteUrl + '/img/og-image.jpg'; }
      if (phone) common.telephone = phone.startsWith('+') ? phone : phone;
      if (email) common.email = email;
      if (social.length) common.sameAs = social.map(([, v]) => v);
      const org = Object.assign({ '@type': 'Organization', '@id': orgId }, common);
      const biz = Object.assign({ '@type': 'LocalBusiness', '@id': (siteUrl ? siteUrl + '/' : '') + '#localbusiness', parentOrganization: { '@id': orgId } }, common);
      return JSON.stringify({ '@context': 'https://schema.org', '@graph': [org, biz] });
    }

    function head(page) {
      const seo = cfg.seo[page.id];
      const title = t(seo.title), desc = t(seo.description);
      const alts = LANGS.map((l) => ({ l, u: absUrl(l, page.file) }));
      const self = absUrl(lang, page.file);
      const rel = (l) => (l === lang ? page.file : otherHref(page.id));
      const lines = [
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        `<title>${esc(title)}</title>`,
        `<meta name="description" content="${esc(desc)}">`,
        `<meta name="robots" content="${draft ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'}">`,
        siteUrl ? `<link rel="canonical" href="${esc(self)}">` : '',
        ...alts.map((a) => `<link rel="alternate" hreflang="${a.l}" href="${esc(a.u || rel(a.l))}">`),
        `<link rel="alternate" hreflang="x-default" href="${esc(alts[0].u || rel('en'))}">`,
        `<meta name="theme-color" content="#173b2a">`,
        `<meta property="og:type" content="website">`,
        `<meta property="og:site_name" content="${esc(t(cfg.site.brandName))}">`,
        `<meta property="og:title" content="${esc(title)}">`,
        `<meta property="og:description" content="${esc(desc)}">`,
        `<meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'ne_NP'}">`,
        `<meta property="og:locale:alternate" content="${lang === 'en' ? 'ne_NP' : 'en_US'}">`,
        siteUrl ? `<meta property="og:url" content="${esc(self)}">` : '',
        siteUrl ? `<meta property="og:image" content="${esc(siteUrl + '/img/og-image.jpg')}">` : '',
        siteUrl ? '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : '',
        siteUrl ? `<meta property="og:image:alt" content="${esc(t(cfg.home.hero.image.alt))}">` : '',
        `<meta name="twitter:card" content="${siteUrl ? 'summary_large_image' : 'summary'}">`,
        `<meta name="twitter:title" content="${esc(title)}">`,
        `<meta name="twitter:description" content="${esc(desc)}">`,
        siteUrl ? `<meta name="twitter:image" content="${esc(siteUrl + '/img/og-image.jpg')}">` : '',
        `<link rel="icon" href="${prefix}favicon.ico" sizes="48x48">`,
        `<link rel="icon" type="image/png" sizes="32x32" href="${prefix}favicon-32.png">`,
        `<link rel="apple-touch-icon" href="${prefix}apple-touch-icon.png">`,
        `<link rel="manifest" href="${prefix}site.webmanifest">`,
        `<script>document.documentElement.className+=' js'</script>`,
        `<link rel="stylesheet" href="${prefix}css/style.css">`,
        `<script type="application/ld+json">${jsonLd()}</script>`,
      ];
      return lines.filter(Boolean).join('\n');
    }

    function layout(page, main, extraBody = '') {
      return `<!doctype html>
<html lang="${lang}" dir="ltr">
<!-- Website by CODARC - https://codarc.com.np -->
${draft ? '<!-- DRAFT BUILD: placeholders are still unfilled (see build log). Do NOT deliver this version. -->\n' : ''}<head>
${head(page)}
</head>
<body class="page-${page.id}">
${sprite()}
<a class="skip" href="#main">${esc(ui('skip'))}</a>
${header(page)}
<main id="main">
${main}
</main>
${footer()}
${stickyBar()}
${extraBody}
<script src="${prefix}js/main.js" defer></script>
</body>
</html>
`;
    }

    // ---------- shared page pieces ----------
    const pageHero = (title, intro) => `<section class="page-hero">
  <div class="wrap">
    <p class="eyebrow">${esc(t(cfg.site.brandName))}</p>
    <h1 class="page-hero__title">${esc(title)}</h1>
    <p class="page-hero__intro">${esc(intro)}</p>
  </div>
</section>`;

    const sectionHead = (eyebrow, title, text, extra = '') => `<div class="section-head ${extra}">
  ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}
  <h2 class="section-title">${esc(title)}</h2>
  ${text ? `<p class="section-text">${esc(text)}</p>` : ''}
</div>`;

    const dealerBand = () => `<section class="band band--green">
  <div class="wrap band__in">
    <div class="band__copy reveal">
      <h2 class="band__title">${esc(t(cfg.home.dealerCta.title))}</h2>
      <p>${esc(t(cfg.home.dealerCta.text))}</p>
    </div>
    <div class="band__actions reveal" style="--d:90ms">
      <a class="btn btn--gold" href="${pageHref('wholesale')}">${esc(ui('becomeDealer'))}${icon('arrow')}</a>
      ${btnWA(ui('waDealer'), ui('chatWhatsApp'), 'btn--onDark')}
    </div>
  </div>
</section>`;

    const contactStrip = () => {
      const cards = [];
      cards.push(`<a class="c-card c-card--wa" href="${esc(waUrl(ui('waGeneral')))}" target="_blank" rel="noopener">${icon('whatsapp')}<span class="c-card__k">${esc(ui('whatsapp'))}</span><span class="c-card__v">${esc(waDisplay || ui('chatWhatsApp'))}</span></a>`);
      if (telUrl) cards.push(`<a class="c-card" href="${esc(telUrl)}">${icon('phone')}<span class="c-card__k">${esc(ui('phone'))}</span><span class="c-card__v">${esc(String(cfg.contact.phone).trim())}</span></a>`);
      if (email) cards.push(`<a class="c-card" href="mailto:${esc(email)}">${icon('mail')}<span class="c-card__k">${esc(ui('email'))}</span><span class="c-card__v">${esc(email)}</span></a>`);
      cards.push(`<a class="c-card" href="${esc(directionsUrl)}" target="_blank" rel="noopener">${icon('pin')}<span class="c-card__k">${esc(ui('address'))}</span><span class="c-card__v">${esc(t(cfg.contact.address.short))}</span></a>`);
      return `<section class="section section--tint">
  <div class="wrap">
    ${sectionHead(null, t(cfg.home.contactStrip.title), t(cfg.home.contactStrip.text), 'section-head--center')}
    <div class="c-grid reveal" style="--cols:${cards.length}">${cards.join('')}</div>
  </div>
</section>`;
    };

    // ---------- pages ----------
    const render = {};

    render.home = (page) => {
      const h = cfg.home;
      const trust = h.trust.map((x, i) => `<li class="trust__item ${reveal(i)}">
  <span class="trust__icon">${icon(x.icon)}</span>
  <div><h3>${esc(t(x.title))}</h3><p>${esc(t(x.text))}</p></div>
</li>`).join('');
      const featured = products.filter((p) => p.featured).slice(0, 3);
      const featList = (featured.length ? featured : products.slice(0, 3)).map((p) => productCard(p, 'home')).join('');
      return `<section class="hero">
  <div class="hero__glow" aria-hidden="true"></div>
  <div class="wrap hero__top">
    <div class="hero__copy">
      <p class="eyebrow rise">${esc(t(h.hero.eyebrow))}</p>
      <h1 class="hero__title rise" style="--d:70ms"><span class="hero__brand">${esc(t(cfg.site.brandName))}</span><span class="hero__sub">${esc(t(cfg.site.brandSub))}</span></h1>
    </div>
    <div class="hero__side rise" style="--d:140ms">
      <p class="hero__tagline">${esc(t(cfg.site.tagline))}</p>
      <p class="hero__lead">${esc(t(h.hero.lead))}</p>
      <div class="btn-row">
        <a class="btn btn--primary" href="${pageHref('products')}">${esc(ui('viewProducts'))}${icon('arrow')}</a>
        <a class="btn btn--line" href="${pageHref('wholesale')}">${esc(ui('becomeDealer'))}</a>
      </div>
    </div>
  </div>
  <div class="wrap">
    <figure class="hero__media">
      ${picture(h.hero.image.id, t(h.hero.image.alt), { eager: true, sizes: '(min-width: 1280px) 1200px, 100vw' })}
      <figcaption class="hero__badge">
        <img src="${prefix}img/logo-seal.png" width="84" height="84" alt="${esc(t(cfg.site.logo.alt))}" decoding="async">
        <span><small>${esc(ui('registeredOffice'))}</small><strong>${esc(t(cfg.contact.address.short))}</strong></span>
      </figcaption>
    </figure>
  </div>
</section>

<section class="trust" aria-label="${esc(t(cfg.site.brandName))}">
  <div class="wrap"><ul class="trust__grid">${trust}</ul></div>
</section>

<section class="section">
  <div class="wrap">
    ${sectionHead(t(h.featured.eyebrow), t(h.featured.title), t(h.featured.text))}
    <ul class="p-grid">${featList}</ul>
    <p class="center reveal"><a class="btn btn--line" href="${pageHref('products')}">${esc(ui('seeAllProducts'))}${icon('arrow')}</a></p>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap split">
    <figure class="split__media reveal">${picture(h.aboutTeaser.image.id, t(h.aboutTeaser.image.alt), { sizes: '(min-width: 900px) 560px, 92vw' })}</figure>
    <div class="split__copy reveal" style="--d:100ms">
      <p class="eyebrow">${esc(t(h.aboutTeaser.eyebrow))}</p>
      <h2 class="section-title">${esc(t(h.aboutTeaser.title))}</h2>
      <p class="section-text">${esc(t(h.aboutTeaser.text))}</p>
      <p><a class="btn btn--primary" href="${pageHref('about')}">${esc(ui('readMore'))}${icon('arrow')}</a></p>
    </div>
  </div>
</section>

${dealerBand()}
${contactStrip()}`;
    };

    render.about = (page) => {
      const a = cfg.about;
      const items = a.vision.items.map((x, i) => `<li class="v-card ${reveal(i % 3)}">
  <span class="v-card__icon">${icon(x.icon)}</span>
  <h3>${esc(t(x.title))}</h3>
  <p>${esc(t(x.text))}</p>
</li>`).join('');
      const story = C.cleanText(a.ownerStory.text[lang]);
      const storyBlock = story
        ? `<section class="section"><div class="wrap prose-wrap"><div class="prose reveal"><h2 class="section-title">${esc(t(a.ownerStory.title))}</h2>${paragraphs(story)}</div></div></section>`
        : (a.ownerStory.text.en.trim() || a.ownerStory.text.ne.trim())
          ? `<section class="section"><div class="wrap prose-wrap"><aside class="draft-note" role="note"><strong>${esc(t(a.ownerStory.title))}</strong>
  <p>OWNER STORY GOES HERE. Open site.config.json, find "about" > "ownerStory" and write the owner's own story in English and Nepali. Until then this box is only a reminder and shows on draft builds only.</p></aside></div></section>`
          : '';
      const certs = (cfg.site.certifications || []).length
        ? `<section class="section section--tint"><div class="wrap"><ul class="certs">${cfg.site.certifications.map((c) => `<li>${icon('check')}${esc(t(c))}</li>`).join('')}</ul></div></section>` : '';
      return `${pageHero(t(a.title), t(a.intro))}
<section class="section">
  <div class="wrap split split--rev">
    <div class="split__copy reveal">
      <h2 class="section-title">${esc(t(a.who.title))}</h2>
      <div class="prose">${a.who.paragraphs.map((p) => `<p>${esc(t(p))}</p>`).join('')}</div>
    </div>
    <figure class="split__media split__media--tall reveal" style="--d:100ms">${picture(a.who.image.id, t(a.who.image.alt), { sizes: '(min-width: 900px) 480px, 92vw' })}</figure>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    ${sectionHead(null, t(a.vision.title), t(a.vision.intro), 'section-head--center')}
    <ul class="v-grid">${items}</ul>
  </div>
</section>
${certs}
${storyBlock}
${dealerBand()}`;
    };

    render.products = (page) => {
      const pp = cfg.productsPage;
      const filters = usedCats.length > 1
        ? `<div class="filters" role="group" aria-label="${esc(ui('filterLabel'))}" data-filters>
  <button type="button" class="filter is-on" data-filter="all" aria-pressed="true">${esc(ui('all'))}</button>
  ${usedCats.map((c) => `<button type="button" class="filter" data-filter="${c.id}" aria-pressed="false">${esc(t(c.name))}</button>`).join('')}
</div>
<p class="sr-only" role="status" aria-live="polite" data-count data-template="${esc(ui('showing'))}"></p>` : '';
      return `${pageHero(t(pp.title), t(pp.intro))}
<section class="section section--flush">
  <div class="wrap">
    ${filters}
    <ul class="p-grid" data-grid>${products.map((p) => productCard(p, 'page')).join('')}</ul>
    <p class="center muted">${esc(t(pp.note))} ${btnWA(ui('waGeneral'), ui('askWhatsApp'), 'btn--sm')}</p>
  </div>
</section>
${products.map(productModal).join('\n')}
${dealerBand()}`;
    };

    render.gallery = (page) => {
      const g = cfg.galleryPage;
      const items = cfg.gallery.filter((x) => x.enabled !== false);
      const tiles = items.map((x, i) => {
        const inf = imgInfo(x.id);
        const ratio = inf.w / inf.h;
        const shape = ratio > 1.8 ? ' g-item--wide' : ratio < 0.75 ? ' g-item--tall' : '';
        const big = `${prefix}img/${inf.largest.name}`;
        return `<li class="g-item${shape} ${reveal(i % 4)}">
  <a href="${big}" data-lightbox data-caption="${esc(t(x.caption))}" data-w="${inf.w}" data-h="${inf.h}" aria-label="${esc(ui('openPhoto') + ': ' + t(x.caption))}">
    ${picture(x.id, t(x.alt), { sizes: shape.includes('wide') ? '(min-width: 900px) 760px, 96vw' : '(min-width: 900px) 380px, 48vw' })}
    <span class="g-cap">${esc(t(x.caption))}</span>
  </a>
</li>`;
      }).join('');
      const lightbox = `<dialog class="lightbox" id="lightbox" aria-label="${esc(t(g.title))}" data-photo-of="${esc(ui('photoOf'))}">
  <button type="button" class="lb__btn lb__close" data-lb-close aria-label="${esc(ui('close'))}">${icon('x')}</button>
  <button type="button" class="lb__btn lb__prev" data-lb-prev aria-label="${esc(ui('prev'))}">${icon('left')}</button>
  <button type="button" class="lb__btn lb__next" data-lb-next aria-label="${esc(ui('next'))}">${icon('right')}</button>
  <figure class="lb__fig"><img class="lb__img" alt="" decoding="async"><figcaption class="lb__cap"><span data-lb-text></span><span class="lb__count" data-lb-count></span></figcaption></figure>
</dialog>`;
      return `${pageHero(t(g.title), t(g.intro))}
<section class="section section--flush">
  <div class="wrap"><ul class="gallery" data-gallery>${tiles}</ul></div>
</section>
${lightbox}
${dealerBand()}`;
    };

    render.wholesale = (page) => {
      const w = cfg.wholesale;
      const why = w.why.items.map((x, i) => `<li class="v-card ${reveal(i)}"><span class="v-card__icon">${icon(x.icon)}</span><h3>${esc(t(x.title))}</h3><p>${esc(t(x.text))}</p></li>`).join('');
      const steps = w.steps.items.map((x, i) => `<li class="step ${reveal(i)}"><span class="step__n" aria-hidden="true">${i + 1}</span><div><h3>${esc(t(x.title))}</h3><p>${esc(t(x.text))}</p></div></li>`).join('');
      const send = w.send.items.map((x) => `<li>${icon('check')}<span>${esc(t(x))}</span></li>`).join('');
      const terms = C.cleanText(w.terms.text[lang]);
      return `${pageHero(t(w.title), t(w.intro))}
<section class="section">
  <div class="wrap">
    ${sectionHead(null, t(w.why.title), null)}
    <div class="why">
      <ul class="v-grid v-grid--2">${why}</ul>
      <figure class="why__media reveal">${picture(w.image.id, t(w.image.alt), { sizes: '(min-width: 900px) 360px, 92vw' })}</figure>
    </div>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    ${sectionHead(null, t(w.steps.title), null)}
    <ol class="steps">${steps}</ol>
  </div>
</section>

<section class="section">
  <div class="wrap split split--top">
    <div class="split__copy reveal">
      <h2 class="section-title">${esc(t(w.send.title))}</h2>
      <ul class="checks">${send}</ul>
      ${terms ? `<div class="terms"><h3>${esc(t(w.terms.title))}</h3>${paragraphs(terms)}</div>` : ''}
    </div>
    <div class="action-card reveal" style="--d:100ms">
      <h2>${esc(t(w.actionsTitle))}</h2>
      <p class="muted">${esc(t(w.intro))}</p>
      <div class="action-card__btns">
        ${btnWA(ui('waDealer'), ui('chatWhatsApp'))}
        ${btnCall()}
        ${btnMail(ui('emailDealerSubject'), ui('emailDealerBody'))}
      </div>
    </div>
  </div>
</section>`;
    };

    render.contact = (page) => {
      const cp = cfg.contactPage;
      const street = C.cleanText(cfg.contact.address.street[lang]);
      const hours = C.cleanText(cfg.contact.hours[lang]);
      const rows = [];
      rows.push(`<li class="info"><span class="info__icon">${icon('whatsapp')}</span><div><h3>${esc(ui('whatsapp'))}</h3>${waDisplay ? `<p>${esc(waDisplay)}</p>` : ''}<p>${btnWA(ui('waGeneral'), ui('chatWhatsApp'), 'btn--sm')}</p></div></li>`);
      if (telUrl) rows.push(`<li class="info"><span class="info__icon">${icon('phone')}</span><div><h3>${esc(ui('phone'))}</h3><p><a class="link" href="${esc(telUrl)}">${esc(String(cfg.contact.phone).trim())}</a></p></div></li>`);
      if (email) rows.push(`<li class="info"><span class="info__icon">${icon('mail')}</span><div><h3>${esc(ui('email'))}</h3><p><a class="link" href="mailto:${esc(email)}">${esc(email)}</a></p></div></li>`);
      rows.push(`<li class="info"><span class="info__icon">${icon('pin')}</span><div><h3>${esc(ui('address'))}</h3><p>${esc(t(cfg.contact.address.registered))}</p>${street ? `<p>${esc(street)}</p>` : ''}<p>${btnDir('btn--sm')}</p></div></li>`);
      rows.push(`<li class="info"><span class="info__icon">${icon('clock')}</span><div><h3>${esc(ui('hours'))}</h3><p>${esc(hours || ui('hoursFallback'))}</p></div></li>`);
      const socials = social.length ? `<div class="social-block"><h3>${esc(ui('follow'))}</h3><ul class="social social--dark">${social.map(([k, v]) => `<li><a href="${esc(v)}" target="_blank" rel="noopener me" aria-label="${esc(k.charAt(0).toUpperCase() + k.slice(1))}">${icon(k)}</a></li>`).join('')}</ul></div>` : '';
      return `${pageHero(t(cp.title), t(cp.intro))}
<section class="section section--flush">
  <div class="wrap contact-grid">
    <ul class="info-list reveal">${rows.join('')}</ul>
    <div class="reveal" style="--d:100ms">
      <div class="map" data-map>
        <div class="map__fallback">
          ${icon('wifi')}
          <strong>${esc(ui('mapFallbackTitle'))}</strong>
          <p>${esc(ui('mapFallbackText'))}</p>
          <p class="map__addr">${esc(t(cfg.contact.address.registered))}</p>
          <a class="btn btn--line btn--sm" href="${esc(mapOpen)}" target="_blank" rel="noopener">${icon('nav')}<span>${esc(ui('openInMaps'))}</span></a>
        </div>
        <iframe class="map__frame" title="${esc(ui('mapTitle'))}" src="${esc(mapEmbed)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
      </div>
      <div class="map__actions">${btnDir()}<a class="link" href="${esc(mapOpen)}" target="_blank" rel="noopener">${esc(ui('openInMaps'))}</a></div>
      ${socials}
    </div>
  </div>
</section>`;
    };

    return { render, layout, pageHref, otherHref, absUrl, ui, t, prefix };
  }

  // ---------- build all ----------
  const out = new Map();
  const R = {};
  for (const lang of LANGS) R[lang] = forLang(lang);

  for (const lang of LANGS) {
    const r = R[lang];
    for (const page of PAGES) {
      const html = r.layout(page, r.render[page.id](page));
      out.set((lang === 'ne' ? 'ne/' : '') + page.file, html);
    }
  }

  // 404 (root-relative paths so it works at any depth; basePath supports sub-folder hosting)
  {
    const r = R.en, n = R.ne;
    const bp = basePath;
    const link = (l, file) => `${bp}/${l === 'ne' ? 'ne/' : ''}${file}`;
    out.set('404.html', `<!doctype html>
<html lang="en">
<!-- Website by CODARC - https://codarc.com.np -->
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(r.ui('notFoundTitle'))} | ${esc(cfg.site.brandName.en)}</title>
<link rel="icon" href="${bp}/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="${bp}/favicon-32.png">
<link rel="stylesheet" href="${bp}/css/style.css">
</head>
<body class="page-404">
<main class="nf">
  <img class="nf__seal" src="${bp}/img/logo-seal.png" width="96" height="96" alt="${esc(cfg.site.logo.alt.en)}">
  <p class="eyebrow">404</p>
  <h1>${esc(r.ui('notFoundTitle'))} <span lang="ne">/ ${esc(n.ui('notFoundTitle'))}</span></h1>
  <p>${esc(r.ui('notFoundText'))}</p>
  <p lang="ne">${esc(n.ui('notFoundText'))}</p>
  <p class="btn-row btn-row--center">
    <a class="btn btn--primary" href="${link('en', 'index.html')}">${esc(r.ui('backHome'))}</a>
    <a class="btn btn--line" href="${link('en', 'products.html')}">${esc(cfg.ui.nav.products.en)}</a>
    <a class="btn btn--line" href="${link('ne', 'index.html')}" lang="ne">${esc(n.ui('backHome'))}</a>
  </p>
</main>
</body>
</html>
`);
  }

  // sitemap, robots, manifest, headers
  if (siteUrl) {
    const urls = PAGES.map((p) => {
      const loc = (l) => absUrl2(siteUrl, l, p.file);
      return `  <url>\n    <loc>${loc('en')}</loc>\n    <xhtml:link rel="alternate" hreflang="en" href="${loc('en')}"/>\n    <xhtml:link rel="alternate" hreflang="ne" href="${loc('ne')}"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="${loc('en')}"/>\n  </url>\n  <url>\n    <loc>${loc('ne')}</loc>\n    <xhtml:link rel="alternate" hreflang="en" href="${loc('en')}"/>\n    <xhtml:link rel="alternate" hreflang="ne" href="${loc('ne')}"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="${loc('en')}"/>\n  </url>`;
    }).join('\n');
    out.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`);
  }
  out.set('robots.txt', draft
    ? '# DRAFT BUILD - placeholders are still unfilled. Search engines are told to stay away.\nUser-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\n${siteUrl ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ''}`);
  out.set('site.webmanifest', JSON.stringify({
    name: cfg.site.legalName.en, short_name: cfg.site.brandName.en, lang: 'en', start_url: 'index.html', display: 'standalone',
    background_color: '#faf6ee', theme_color: '#173b2a',
    icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }],
  }, null, 2) + '\n');
  out.set('_headers', `# Used by Netlify and Cloudflare Pages (ignored elsewhere)\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/img/*\n  Cache-Control: public, max-age=604800\n/css/*\n  Cache-Control: public, max-age=3600\n/js/*\n  Cache-Control: public, max-age=3600\n`);

  return { files: out, usedImages: collectUsedImages(cfg), siteUrl, draft };
}

function absUrl2(siteUrl, l, file) { return `${siteUrl}/${l === 'ne' ? 'ne/' : ''}${file === 'index.html' ? '' : file}`; }

function collectUsedImages(cfg) {
  const ids = new Set();
  const add = (x) => x && x.id && ids.add(x.id);
  add(cfg.home.hero.image); add(cfg.home.aboutTeaser.image); add(cfg.about.who.image); add(cfg.wholesale.image);
  cfg.products.filter((p) => p.enabled !== false).forEach((p) => p.images.forEach(add));
  cfg.gallery.filter((g) => g.enabled !== false).forEach(add);
  return [...ids];
}

module.exports = { create, PAGES };
