#!/usr/bin/env node
'use strict';
/*
 * Taste Of Nepal Agro Foods And Packing Pvt. Ltd. - static site builder (zero dependencies).
 *
 *   node build.js            build the site into dist/
 *   node build.js --strict   same, but exits with an error if any placeholder is still unfilled
 *
 * Reads site.config.json, checks it, and writes real HTML pages:
 *   English  dist/index.html, about.html, products.html, gallery.html, wholesale.html, contact.html
 *   Nepali   dist/ne/ (same pages)
 *
 * Website by CODARC - https://codarc.com.np
 */
const fs = require('fs');
const path = require('path');
const C = require('./lib/config');
const R = require('./lib/render');

const ROOT = __dirname;
const argVal = (n) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : null; };
const DIST = argVal('--out') ? path.resolve(argVal('--out')) : path.join(ROOT, 'dist');
const strict = process.argv.includes('--strict');

const color = (c, s) => (process.stdout.isTTY ? `\x1b[${c}m${s}\x1b[0m` : s);
const red = (s) => color('31', s), yellow = (s) => color('33', s), green = (s) => color('32', s), bold = (s) => color('1', s), dim = (s) => color('2', s);

function minifyCss(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}').trim();
}

function copyDir(from, to, filter) {
  fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(from)) {
    if (filter && !filter(f)) continue;
    fs.copyFileSync(path.join(from, f), path.join(to, f));
  }
}

function main() {
  console.log(bold('\nTaste Of Nepal - building the website...\n'));
  const report = new C.Report();
  const cfgFile = argVal('--config') ? path.resolve(argVal('--config')) : path.join(ROOT, 'site.config.json');
  const cfg = C.parseJson(cfgFile, report);
  let dims = null;
  if (cfg) {
    if (process.env.SITE_URL) cfg.site.url = process.env.SITE_URL; // for testing only
    dims = C.validate(cfg, { root: ROOT }, report);
  }

  if (report.errors.length) {
    console.log(red(bold(`${report.errors.length} problem(s) must be fixed before the site can be built:\n`)));
    report.errors.forEach((e, i) => {
      console.log(red(`  ${i + 1}. ${e.where}`));
      console.log(`     ${e.what}`);
      if (e.fix) console.log(green(`     How to fix: ${e.fix}`));
      console.log('');
    });
    console.log(red('Build stopped. Nothing was written to dist/.\n'));
    process.exit(1);
  }

  const placeholders = C.collectPlaceholders(cfg);

  // ---- render
  let result;
  try {
    result = R.create(cfg, { root: ROOT, placeholderCount: placeholders.length });
  } catch (e) {
    console.log(red('Build failed while writing the pages: ' + e.message));
    console.log('This usually means a text is missing in site.config.json. Check the section named in the message.\n');
    if (process.env.DEBUG) console.log(e.stack);
    process.exit(1);
  }

  // ---- write dist
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(path.join(DIST, 'ne'), { recursive: true });
  for (const [rel, content] of result.files) {
    const f = path.join(DIST, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, content);
  }
  // css (minified), js, fonts
  fs.mkdirSync(path.join(DIST, 'css'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'css', 'style.css'), minifyCss(fs.readFileSync(path.join(ROOT, 'src/css/style.css'), 'utf8')));
  copyDir(path.join(ROOT, 'src/js'), path.join(DIST, 'js'));
  copyDir(path.join(ROOT, 'src/fonts'), path.join(DIST, 'fonts'));
  // optional extra files copied as-is to the site root (e.g. CNAME for GitHub Pages)
  if (fs.existsSync(path.join(ROOT, 'static'))) copyDir(path.join(ROOT, 'static'), DIST);
  // images actually used by enabled products / gallery / pages (people photos etc. are NOT shipped unless enabled)
  const imgOut = path.join(DIST, 'img');
  fs.mkdirSync(imgOut, { recursive: true });
  let imgCount = 0, imgBytes = 0;
  for (const id of result.usedImages) {
    for (const suffix of ['-600', '-1200']) {
      const f = path.join(ROOT, 'images', id + suffix + '.jpg');
      if (fs.existsSync(f)) { fs.copyFileSync(f, path.join(imgOut, id + suffix + '.jpg')); imgCount++; imgBytes += fs.statSync(f).size; }
    }
  }
  // brand: logos + social image in img/, icons at the site root
  for (const f of fs.readdirSync(path.join(ROOT, 'brand'))) {
    const isRootIcon = /^(favicon|icon-|apple-touch)/.test(f);
    fs.copyFileSync(path.join(ROOT, 'brand', f), path.join(isRootIcon ? DIST : imgOut, f));
  }
  // marker so a draft is never delivered by accident
  const draftFile = path.join(DIST, 'DRAFT-DO-NOT-DELIVER.txt');
  if (placeholders.length) {
    fs.writeFileSync(draftFile, `DRAFT BUILD - DO NOT DELIVER\n\n${placeholders.length} placeholder(s) in site.config.json are still unfilled.\nFill them (see PLACEHOLDERS.md), run  node build.js  again and this file disappears.\n\n` + placeholders.map((p) => `- ${p.path}: ${p.note}`).join('\n') + '\n');
  }

  // ---- summary
  const pages = [...result.files.keys()].filter((k) => k.endsWith('.html'));
  console.log(green(`Built ${pages.length} pages (${pages.filter((p) => p.startsWith('ne/')).length} Nepali + ${pages.length - pages.filter((p) => p.startsWith('ne/')).length} English incl. 404) and ${imgCount} image files (${(imgBytes / 1024).toFixed(0)} KB) into dist/`));
  console.log(dim('  Open dist/index.html (double-click) or run  node serve.js  and visit http://localhost:4000\n'));

  if (report.warnings.length) {
    console.log(yellow(bold(`Notes (${report.warnings.length}):`)));
    report.warnings.forEach((w) => console.log(yellow(`  - ${w.where}: ${w.what}`)));
    console.log('');
  }

  if (placeholders.length) {
    console.log(yellow(bold(`PLACEHOLDERS STILL UNFILLED (${placeholders.length}):`)));
    let lastTop = '';
    for (const p of placeholders) {
      const top = p.path.split(/[.[]/)[0];
      if (top !== lastTop) { console.log(bold(`  ${top}`)); lastTop = top; }
      console.log(yellow(`    - ${p.path}`) + dim(`  ${p.note.slice(0, 110)}${p.note.length > 110 ? '...' : ''}`));
    }
    console.log('');
    console.log(red(bold('  !!  Do NOT deliver while placeholders remain.  !!')));
    console.log(red('  This build is marked "noindex" and dist/DRAFT-DO-NOT-DELIVER.txt was added as a reminder.\n'));
    if (strict) process.exit(2);
  } else {
    console.log(green(bold('No placeholders left - the site is ready to deliver.\n')));
  }
}

main();
