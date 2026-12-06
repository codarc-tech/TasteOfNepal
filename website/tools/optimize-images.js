#!/usr/bin/env node
'use strict';
/*
 * Optimises COPIES of the client's photos for the web. Originals in ../../images are never touched.
 * Uses macOS `sips` + Node built-ins only.
 *
 *   node tools/optimize-images.js
 *
 * Output: website/images/<slug>-1200.jpg (max 1200px wide) and <slug>-600.jpg (thumbnail, only when
 * the photo is wider than 600px). JPEG quality ~70 (the client photos are already heavily compressed WhatsApp copies, q80 made them bigger than the originals), metadata stripped, aspect ratio kept.
 * Photos are never up-scaled: the client's photos are max 1280px wide, so a 1920px hero is not
 * possible without blurring - see IMAGE-PLAN.md.
 *
 * Website by CODARC - https://codarc.com.np
 */
const fs = require('fs');
const path = require('path');
const { sips, tmpFile, readImage, crop, writePNG, stripJpegMetadata, jpegSize } = require('./lib/imgio');

const SRC = path.resolve(__dirname, '..', '..', 'images');
const OUT = path.resolve(__dirname, '..', 'images');

// slug <- original file. `cropH` removes the phone-camera watermark ("vivo V25e + date") at the bottom
// by cutting the photo from the top (pixels). `max` = long-edge safety limit.
const MANIFEST = [
  ['protein-laddu-seeds',       'protineLaddu.jpeg',                    { cropH: 515 }],
  ['protein-laddu-trays',       'OurProductProtineLaddu.jpeg',          { cropH: 515 }],
  ['laddu-ingredients',         'MakingOfProtineladdu.jpeg',            { cropH: 515 }],
  ['dried-neuro',               'DriedNeuro.jpeg',                      {}],
  ['neuro-fresh',               'NeuroBeforeDrying.jpeg',               {}],
  ['potato-chips-plate',        'DryFryPatatoChips2.jpeg',              { cropH: 515 }],
  ['potato-chips-plate-tall',   'DryFryPotatoChips.jpeg',               { cropH: 1205 }],
  ['packed-pouches',            'PackedProduct.jpeg',                   {}],
  ['healthy-laddu-label',       'healthyLaddu.jpeg',                    {}],
  ['local-ingredients-gourd',   'UsingLocalAndNaturalIndredients.jpeg', {}],
  ['poster-our-services',       'OurServicesPoster.jpeg',               {}],
  // --- below: people / other brands / documents -> optimised but NOT used by default (see IMAGE-PLAN.md)
  ['making-laddu-table',        'MakingOfProtineLaddu2.jpeg',           { cropH: 515 }],
  ['protein-laddu-jar-person',  'ProtineLadduPacked.jpeg',              {}],
  ['packed-laddu-bag',          'PackedLaddu.jpeg',                     {}],
  ['team-setup-day',            'FoodProcessingPlantSetupDay.jpeg',     {}],
  ['team-opening-day',          'openingDay.jpeg',                      {}],
  ['opening-day-pooja',         'OpeningDayPooja.jpeg',                 { cropH: 1205 }],
  ['pan-registration-day',      'PANRegristationDay.jpeg',              {}],
  ['packaging-check-office',    'ProductandpackagingChecking.jpeg',     {}],
  ['team-group-selfie',         'TON-Group.jpeg',                       {}],
  ['team-meeting-cafe-2',       'TeamMeeting2.jpeg',                    {}],
  ['team-meeting-cafe',         'teamMeeting.jpeg',                     {}],
];

const kb = (n) => (n / 1024).toFixed(0) + ' KB';

function encode(srcPng, outJpg, width, quality) {
  const tmp = tmpFile('.jpg');
  const args = ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(quality)];
  if (width) args.push('--resampleWidth', String(width));
  args.push(srcPng, '--out', tmp);
  sips(args);
  fs.writeFileSync(outJpg, stripJpegMetadata(fs.readFileSync(tmp)));
  fs.unlinkSync(tmp);
}

function main() {
  if (!fs.existsSync(SRC)) { console.error('Cannot find originals folder: ' + SRC); process.exit(1); }
  fs.mkdirSync(OUT, { recursive: true });
  const rows = [];
  for (const [slug, file, opt] of MANIFEST) {
    const from = path.join(SRC, file);
    if (!fs.existsSync(from)) { console.error('Missing original: ' + file); continue; }
    const origBytes = fs.statSync(from).size;
    let img = readImage(from);
    const origW = img.width, origH = img.height;
    if (opt.cropH) img = crop(img, 0, 0, img.width, Math.min(opt.cropH, img.height));
    const mid = tmpFile('.png');
    writePNG(mid, img);
    const result = { slug, file, origW, origH, origBytes, cropped: !!opt.cropH, variants: [] };
    const targets = [[1200, '-1200']];
    if (img.width > 600) targets.push([600, '-600']);
    for (const [w, suffix] of targets) {
      const outFile = path.join(OUT, slug + suffix + '.jpg');
      const width = img.width > w ? w : 0; // never up-scale
      let q = 70;
      encode(mid, outFile, width, q);
      while (fs.statSync(outFile).size > 300 * 1024 && q > 55) { q -= 5; encode(mid, outFile, width, q); }
      const s = jpegSize(fs.readFileSync(outFile));
      result.variants.push({ suffix, w: s.width, h: s.height, bytes: fs.statSync(outFile).size, q });
    }
    fs.unlinkSync(mid);
    rows.push(result);
  }
  const lines = ['| Original file | Original size | Optimised (web) | Result |', '|---|---|---|---|'];
  let totO = 0, totN = 0;
  for (const r of rows) {
    const big = r.variants[0];
    totO += r.origBytes; totN += big.bytes;
    lines.push(`| ${r.file} | ${r.origW}x${r.origH}, ${kb(r.origBytes)} | ${r.variants.map(v => `${v.w}x${v.h} ${kb(v.bytes)} (q${v.q})`).join(' + ')} | ${r.cropped ? 'watermark cropped; ' : ''}${big.bytes < 300 * 1024 ? 'under 300 KB' : 'OVER 300 KB'} |`);
  }
  lines.push('', `Total (large versions): original ${kb(totO)} -> optimised ${kb(totN)}.`);
  const report = lines.join('\n');
  fs.writeFileSync(path.join(OUT, 'optimize-report.md'), report + '\n');
  console.log(report);
}

main();
