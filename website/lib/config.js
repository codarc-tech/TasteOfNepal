'use strict';
// Loads and validates site.config.json and finds every [[PLACEHOLDER: ...]] that is still unfilled.
// Website by CODARC - https://codarc.com.np
const fs = require('fs');
const path = require('path');
const { jpegSize } = require('../tools/lib/imgio');

const PH_RE = /\[\[\s*PLACEHOLDER\s*:?([^\]]*)\]\]/i;
const isPH = (v) => typeof v === 'string' && PH_RE.test(v);
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const isBi = (v) => isObj(v) && typeof v.en === 'string' && typeof v.ne === 'string' && Object.keys(v).every((k) => k === 'en' || k === 'ne');

class Report {
  constructor() { this.errors = []; this.warnings = []; }
  error(where, what, fix) { this.errors.push({ where, what, fix }); }
  warn(where, what) { this.warnings.push({ where, what }); }
}

function lineCol(text, pos) {
  const before = text.slice(0, pos);
  return { line: before.split('\n').length, col: pos - before.lastIndexOf('\n') };
}

function parseJson(file, report) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) {
    report.error(file, 'Cannot read the config file.', 'Make sure site.config.json is in the same folder as build.js.');
    return null;
  }
  try { return JSON.parse(text); } catch (e) {
    const m = /position (\d+)/.exec(e.message);
    const at = m ? lineCol(text, parseInt(m[1], 10)) : null;
    report.error('site.config.json', 'The file is not valid JSON' + (at ? ` (near line ${at.line}, column ${at.col})` : '') + ': ' + e.message,
      'Common causes: a missing comma between items, a comma after the last item, a missing closing quote, or a double quote " inside text (write \\" instead).');
    return null;
  }
}

/** Walk the whole tree; calls fn(value, pathString) for every string. Keys starting with "_" are notes. */
function walk(node, p, fn) {
  if (typeof node === 'string') return fn(node, p);
  if (Array.isArray(node)) return node.forEach((v, i) => walk(v, `${p}[${i}]`, fn));
  if (isObj(node)) for (const [k, v] of Object.entries(node)) if (!k.startsWith('_')) walk(v, p ? `${p}.${k}` : k, fn);
}

function checkBilingual(node, p, report, allowEmpty) {
  if (Array.isArray(node)) return node.forEach((v, i) => checkBilingual(v, `${p}[${i}]`, report, allowEmpty));
  if (!isObj(node)) return;
  const keys = Object.keys(node).filter((k) => !k.startsWith('_'));
  const hasEn = keys.includes('en'), hasNe = keys.includes('ne');
  if (hasEn !== hasNe) {
    report.error(p, `Only the ${hasEn ? 'English' : 'Nepali'} text is present - the ${hasEn ? 'Nepali ("ne")' : 'English ("en")'} text is missing.`, 'Every text needs both "en" and "ne" side by side.');
    return;
  }
  if (hasEn && hasNe && keys.every((k) => k === 'en' || k === 'ne')) {
    for (const l of ['en', 'ne']) {
      if (typeof node[l] !== 'string') report.error(`${p}.${l}`, 'Text must be a string in quotes.', 'Put the text between "double quotes".');
      else if (!node[l].trim() && !allowEmpty.has(p)) report.error(`${p}.${l}`, `The ${l === 'en' ? 'English' : 'Nepali'} text is empty.`, 'Write the text, or if it is not known yet use [[PLACEHOLDER: what is needed]].');
    }
    return;
  }
  for (const [k, v] of Object.entries(node)) if (!k.startsWith('_')) checkBilingual(v, p ? `${p}.${k}` : k, report, allowEmpty);
}

// ---------- value cleaners (used by the build as well) ----------
function digitsOnly(s) { return String(s).replace(/[\s().-]/g, ''); }
function cleanPhone(v) { return isPH(v) || !v ? null : digitsOnly(v); }
function cleanWhatsApp(v) { return isPH(v) || !v ? null : digitsOnly(v).replace(/^\+/, ''); }
function cleanEmail(v) { return isPH(v) || !v ? null : String(v).trim(); }
function cleanUrl(v) { return isPH(v) || !v ? null : String(v).trim(); }
function extractIframeSrc(v) {
  const m = /src\s*=\s*["']([^"']+)["']/i.exec(v);
  return m ? m[1].replace(/&amp;/g, '&') : v.trim();
}
function cleanText(v) { return isPH(v) || v == null || !String(v).trim() ? null : String(v); }

function validate(cfg, ctx, report) {
  const { root } = ctx;
  const allowEmpty = new Set(['wholesale.terms.text', 'about.ownerStory.text']);
  checkBilingual(cfg, '', report, allowEmpty);

  // ---- required sections
  for (const k of ['site', 'contact', 'ui', 'seo', 'home', 'about', 'productsPage', 'categories', 'products', 'galleryPage', 'gallery', 'wholesale', 'contactPage']) {
    if (cfg[k] == null) report.error(k, `The section "${k}" is missing from site.config.json.`, 'Restore it from the original file.');
  }
  if (report.errors.length && !cfg.site) return;

  // ---- site
  const s = cfg.site || {};
  if (!isPH(s.url) && s.url) {
    if (!/^https?:\/\/[^\s/]+(\/[^\s]*)?$/.test(s.url)) report.error('site.url', `"${s.url}" is not a valid web address.`, 'Write it like https://www.yourdomain.com (with https://, no spaces).');
    else if (s.url.startsWith('http://')) report.warn('site.url', 'The address starts with http:// - use https:// once the domain has a certificate (Netlify / Cloudflare / GitHub Pages give it free).');
  }
  for (const f of ['logo-seal.png', 'logo-seal-cream.png', 'favicon.ico', 'favicon-32.png', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'og-image.jpg']) {
    if (!fs.existsSync(path.join(root, 'brand', f))) report.error('brand/' + f, 'Logo / icon file is missing.', 'Run:  node tools/make-brand-assets.js  (it builds all logo and icon files from ../images/logo.jpeg).');
  }

  // ---- contact formats
  const c = cfg.contact || {};
  if (!isPH(c.phone) && c.phone) {
    const d = digitsOnly(c.phone);
    if (!/^\+?\d{7,15}$/.test(d)) report.error('contact.phone', `"${c.phone}" does not look like a phone number.`, 'Use digits only (spaces and dashes are fine), e.g. 9800000000, 061-520000 or +977 9800000000.');
  }
  if (!isPH(c.whatsapp) && c.whatsapp) {
    const d = digitsOnly(c.whatsapp).replace(/^\+/, '');
    if (!/^\d{10,15}$/.test(d)) report.error('contact.whatsapp', `"${c.whatsapp}" is not a valid WhatsApp number.`, 'WhatsApp needs the country code, digits only: for a Nepal mobile 98XXXXXXXX write 97798XXXXXXXX.');
    else if (/^9[78]\d{8}$/.test(d)) report.error('contact.whatsapp', `"${c.whatsapp}" has no country code, so the WhatsApp link would not work.`, 'Add 977 in front: ' + '977' + d);
    else if (d.startsWith('0')) report.error('contact.whatsapp', 'The number must not start with 0.', 'Remove the leading 0 and add the country code (977 for Nepal).');
  }
  if (!isPH(c.email) && c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(c.email).trim())) report.error('contact.email', `"${c.email}" is not a valid email address.`, 'Write it like name@example.com.');
  for (const [k, v] of Object.entries((c.social) || {})) {
    if (k.startsWith('_') || isPH(v) || !v) continue;
    if (!/^https?:\/\/\S+$/.test(v)) report.error('contact.social.' + k, `"${v}" is not a full web link.`, 'Paste the complete link starting with https://');
  }
  const map = c.map || {};
  if (!isPH(map.embedUrl) && map.embedUrl) {
    const src = extractIframeSrc(map.embedUrl);
    if (!/^https:\/\//.test(src) || !/google\.[a-z.]+\/maps|maps\.google|goo\.gl\/maps|maps\.app\.goo\.gl/.test(src)) report.error('contact.map.embedUrl', 'This does not look like a Google Maps embed link.', 'In Google Maps open the place > Share > "Embed a map" > Copy HTML, and paste it here (the build extracts the link).');
    else if (!/\/maps\/embed|output=embed/.test(src)) report.error('contact.map.embedUrl', 'This is a normal Maps link, not an embed link - it cannot be shown inside the page.', 'Use Share > "Embed a map" > Copy HTML (not "Send a link").');
  }
  if (!isPH(map.directionsUrl) && map.directionsUrl && !/^https:\/\//.test(map.directionsUrl)) report.error('contact.map.directionsUrl', 'The directions link must start with https://', 'Paste the Share link of the place from Google Maps.');
  if (!s.certifications || !Array.isArray(s.certifications)) report.error('site.certifications', 'Must be a list (can be empty: []).', 'Write [] if there are no certificates.');

  // ---- images (enabled only)
  const need = new Map(); // id -> where
  const needImg = (id, where, alt) => {
    if (!id) return report.error(where, 'No image id given.', 'Write the image name without extension, e.g. "protein-laddu-seeds".');
    if (!need.has(id)) need.set(id, where);
    if (!isBi(alt) || !alt.en.trim() || !alt.ne.trim()) report.error(where + '.alt', 'Alt text (picture description) is required in English AND Nepali.', 'Describe what the photo shows in one short sentence per language.');
  };
  needImg(cfg.home && cfg.home.hero && cfg.home.hero.image && cfg.home.hero.image.id, 'home.hero.image', cfg.home && cfg.home.hero && cfg.home.hero.image && cfg.home.hero.image.alt);
  needImg(cfg.home && cfg.home.aboutTeaser && cfg.home.aboutTeaser.image && cfg.home.aboutTeaser.image.id, 'home.aboutTeaser.image', cfg.home && cfg.home.aboutTeaser && cfg.home.aboutTeaser.image && cfg.home.aboutTeaser.image.alt);
  needImg(cfg.about && cfg.about.who && cfg.about.who.image && cfg.about.who.image.id, 'about.who.image', cfg.about && cfg.about.who && cfg.about.who.image && cfg.about.who.image.alt);
  needImg(cfg.wholesale && cfg.wholesale.image && cfg.wholesale.image.id, 'wholesale.image', cfg.wholesale && cfg.wholesale.image && cfg.wholesale.image.alt);

  const catIds = new Set((cfg.categories || []).map((x) => x.id));
  const seen = new Set();
  (cfg.products || []).forEach((p, i) => {
    const where = `products[${i}]${p.id ? ' (' + p.id + ')' : ''}`;
    if (!p.id || !/^[a-z0-9-]+$/.test(p.id)) report.error(where + '.id', 'Product id must be lowercase letters, numbers and dashes only.', 'Example: "protein-laddu".');
    if (seen.has(p.id)) report.error(where + '.id', `Duplicate product id "${p.id}".`, 'Each product needs its own id.');
    seen.add(p.id);
    if (!catIds.has(p.category)) report.error(where + '.category', `Category "${p.category}" does not exist.`, 'Use one of: ' + [...catIds].join(', '));
    if (p.enabled === false) return;
    if (!Array.isArray(p.images) || !p.images.length) report.error(where + '.images', 'An enabled product needs at least one photo.', 'Add a photo, or set "enabled": false until you have one.');
    (p.images || []).forEach((im, j) => needImg(im.id, `${where}.images[${j}]`, im.alt));
    for (const k of ['packSize', 'price']) {
      if (p[k] != null && !isPH(p[k]) && String(p[k]).trim() && k === 'price' && !/\d/.test(p[k])) report.warn(where + '.price', `Price "${p[k]}" has no number in it.`);
    }
  });
  (cfg.gallery || []).forEach((g, i) => {
    if (g.enabled === false) return;
    needImg(g.id, `gallery[${i}]`, g.alt);
  });
  const enabledProducts = (cfg.products || []).filter((p) => p.enabled !== false);
  if (!enabledProducts.length) report.error('products', 'No product is enabled - the Products page would be empty.', 'Set "enabled": true on at least one product.');
  if (!(cfg.gallery || []).some((g) => g.enabled !== false)) report.error('gallery', 'No gallery photo is enabled.', 'Set "enabled": true on at least one photo.');

  const dims = {};
  for (const [id, where] of need) {
    const f = path.join(root, 'images', id + '-1200.jpg');
    if (!fs.existsSync(f)) {
      report.error(where, `Photo "${id}" is missing - expected the file images/${id}-1200.jpg`, 'Put the optimised photo there: run  node tools/optimize-images.js  (see README.md > "Add a photo").');
      continue;
    }
    try { dims[id] = jpegSize(fs.readFileSync(f)); } catch (e) { report.error(where, `images/${id}-1200.jpg is not a readable JPEG.`, 'Re-export the photo as a normal .jpg.'); }
    if (fs.statSync(f).size > 300 * 1024) report.warn(where, `images/${id}-1200.jpg is ${(fs.statSync(f).size / 1024).toFixed(0)} KB (target is under 300 KB).`);
  }

  // ---- SEO lengths
  for (const [page, v] of Object.entries(cfg.seo || {})) {
    for (const l of ['en', 'ne']) {
      if (v.title && v.title[l] && v.title[l].length > 70) report.warn(`seo.${page}.title.${l}`, `Title is ${v.title[l].length} characters - Google may cut it (aim for under 60-70).`);
      if (v.description && v.description[l] && v.description[l].length > 175) report.warn(`seo.${page}.description.${l}`, `Description is ${v.description[l].length} characters - Google may cut it (aim for under 160).`);
    }
  }
  return dims;
}

/** Placeholders that are really shown on the site. Items switched off ("enabled": false) are ignored. */
function pruneDisabled(node) {
  if (Array.isArray(node)) return node.map(pruneDisabled);
  if (isObj(node)) {
    if (node.enabled === false) return {};
    const o = {};
    for (const [k, v] of Object.entries(node)) o[k] = pruneDisabled(v);
    return o;
  }
  return node;
}
function collectPlaceholders(cfg) {
  // keep array positions stable by pruning to empty objects (indexes stay the same)
  const out = [];
  walk(pruneDisabled(cfg), '', (v, p) => { const m = PH_RE.exec(v); if (m) out.push({ path: p, note: (m[1] || '').trim() }); });
  return out;
}

module.exports = { Report, parseJson, validate, collectPlaceholders, isPH, isBi, isObj, cleanPhone, cleanWhatsApp, cleanEmail, cleanUrl, cleanText, extractIframeSrc, digitsOnly };
