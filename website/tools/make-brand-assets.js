#!/usr/bin/env node
'use strict';
/*
 * Builds the logo + favicon + social-share image from the client's logo.jpeg (a black seal on white).
 * Node built-ins + macOS `sips` only. The original logo.jpeg is never modified.
 *
 *   node tools/make-brand-assets.js
 *
 * Output (website/brand/): logo-seal.png (deep-green ink, transparent), logo-seal-cream.png (for dark
 * Website by CODARC - https://codarc.com.np
 */
const fs = require('fs');
const path = require('path');
const { sips, tmpFile, readImage, crop, inkBounds, writePNG, encodePNG, encodeICO, stripJpegMetadata } = require('./lib/imgio');

const ROOT = path.resolve(__dirname, '..');
const LOGO = path.resolve(ROOT, '..', 'images', 'logo.jpeg');
const OUT = path.join(ROOT, 'brand');
const PHOTO = path.resolve(ROOT, '..', 'images', 'protineLaddu.jpeg');

const GREEN = [23, 59, 42];
const CREAM = [250, 246, 238];

/** area-average resize of an RGBA image (premultiplied alpha) */
function areaResize(img, W, H) {
  const out = new Uint8Array(W * H * 4);
  const sx = img.width / W, sy = img.height / H;
  for (let y = 0; y < H; y++) {
    const y0 = y * sy, y1 = (y + 1) * sy;
    for (let x = 0; x < W; x++) {
      const x0 = x * sx, x1 = (x + 1) * sx;
      let r = 0, g = 0, b = 0, a = 0, wsum = 0;
      for (let yy = Math.floor(y0); yy < Math.ceil(y1); yy++) {
        const wy = Math.min(yy + 1, y1) - Math.max(yy, y0);
        for (let xx = Math.floor(x0); xx < Math.ceil(x1); xx++) {
          const wx = Math.min(xx + 1, x1) - Math.max(xx, x0);
          const w = wx * wy;
          const i = (Math.min(yy, img.height - 1) * img.width + Math.min(xx, img.width - 1)) * 4;
          const al = img.data[i + 3] / 255;
          r += img.data[i] * al * w; g += img.data[i + 1] * al * w; b += img.data[i + 2] * al * w;
          a += al * w; wsum += w;
        }
      }
      const o = (y * W + x) * 4;
      if (a > 0) { out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a; out[o + 3] = (a / wsum) * 255; }
    }
  }
  return { width: W, height: H, data: out };
}

function inkToAlpha(src, color) {
  const data = new Uint8Array(src.width * src.height * 4);
  for (let i = 0; i < src.width * src.height; i++) {
    const lum = 0.299 * src.data[i * 4] + 0.587 * src.data[i * 4 + 1] + 0.114 * src.data[i * 4 + 2];
    const a = Math.max(0, Math.min(1, (232 - lum) / (232 - 50)));
    data[i * 4] = color[0]; data[i * 4 + 1] = color[1]; data[i * 4 + 2] = color[2]; data[i * 4 + 3] = Math.round(a * 255);
  }
  return { width: src.width, height: src.height, data };
}

/** draw `top` (RGBA) onto `base` (RGBA, modified) at x,y */
function over(base, top, x0, y0) {
  for (let y = 0; y < top.height; y++) {
    for (let x = 0; x < top.width; x++) {
      const bx = x + x0, by = y + y0;
      if (bx < 0 || by < 0 || bx >= base.width || by >= base.height) continue;
      const t = (y * top.width + x) * 4, b = (by * base.width + bx) * 4;
      const a = top.data[t + 3] / 255;
      for (let c = 0; c < 3; c++) base.data[b + c] = Math.round(top.data[t + c] * a + base.data[b + c] * (1 - a));
      base.data[b + 3] = Math.max(base.data[b + 3], top.data[t + 3]);
    }
  }
}

function solid(W, H, color, round) {
  const data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    let inside = true;
    if (round === 'circle') { const dx = x + 0.5 - W / 2, dy = y + 0.5 - H / 2; inside = dx * dx + dy * dy <= (W / 2) * (W / 2); }
    data[i] = color[0]; data[i + 1] = color[1]; data[i + 2] = color[2]; data[i + 3] = inside ? 255 : 0;
  }
  return { width: W, height: H, data };
}

function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const logo = readImage(LOGO);
  const b = inkBounds(logo, 160);
  const size = Math.max(b.maxX - b.minX, b.maxY - b.minY) + 1;
  const cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2;
  const pad = 0;
  const side = size + pad * 2;
  const x = Math.max(0, Math.round(cx - side / 2)), y = Math.max(0, Math.round(cy - side / 2));
  const sq = crop(logo, x, y, Math.min(side, logo.width - x), Math.min(side, logo.height - y));
  console.log('Seal found at', JSON.stringify(b), '-> square', sq.width + 'x' + sq.height);

  const green = inkToAlpha(sq, GREEN);
  const cream = inkToAlpha(sq, CREAM);
  const s = Math.min(sq.width, sq.height);
  const sqGreen = { ...green, width: s, height: s, data: green.data.slice(0, s * s * 4) };
  // (sq is already ~square; the slice above only guards against a 1px mismatch)

  fs.writeFileSync(path.join(OUT, 'logo-seal.png'), encodePNG(areaResize(green, 192, 192)));
  fs.writeFileSync(path.join(OUT, 'logo-seal-cream.png'), encodePNG(areaResize(cream, 192, 192)));

  // favicons: seal on cream with a little breathing room
  const icon = (px, inset) => {
    const base = solid(px, px, CREAM, null);
    const inner = Math.round(px * (1 - inset * 2));
    over(base, areaResize(green, inner, inner), Math.round((px - inner) / 2), Math.round((px - inner) / 2));
    return base;
  };
  const p16 = encodePNG(icon(16, 0.02)), p32 = encodePNG(icon(32, 0.03)), p48 = encodePNG(icon(48, 0.04));
  fs.writeFileSync(path.join(OUT, 'favicon.ico'), encodeICO([{ size: 16, png: p16 }, { size: 32, png: p32 }, { size: 48, png: p48 }]));
  fs.writeFileSync(path.join(OUT, 'favicon-32.png'), p32);
  fs.writeFileSync(path.join(OUT, 'icon-192.png'), encodePNG(icon(192, 0.07)));
  fs.writeFileSync(path.join(OUT, 'icon-512.png'), encodePNG(icon(512, 0.07)));
  fs.writeFileSync(path.join(OUT, 'apple-touch-icon.png'), encodePNG(icon(180, 0.08)));

  // social share image 1200x630: photo + cream badge with seal
  const photo = readImage(PHOTO);
  const strip = crop(photo, 0, 0, photo.width, 515);
  const t1 = tmpFile('.png'), t2 = tmpFile('.png');
  writePNG(t1, strip);
  sips(['--resampleHeight', '630', t1, '--out', t2]);
  const big = readImage(t2);
  fs.unlinkSync(t1); fs.unlinkSync(t2);
  const og = crop(big, Math.round((big.width - 1200) / 2), 0, 1200, 630);
  // soft dark gradient at the bottom for the badge
  for (let yy = 330; yy < 630; yy++) {
    const k = ((yy - 330) / 300) * 0.55;
    for (let xx = 0; xx < 1200; xx++) {
      const i = (yy * 1200 + xx) * 4;
      og.data[i] = og.data[i] * (1 - k) + GREEN[0] * k;
      og.data[i + 1] = og.data[i + 1] * (1 - k) + GREEN[1] * k;
      og.data[i + 2] = og.data[i + 2] * (1 - k) + GREEN[2] * k;
    }
  }
  over(og, solid(216, 216, CREAM, 'circle'), 48, 366);
  over(og, areaResize(green, 190, 190), 61, 379);
  const t3 = tmpFile('.png'), t4 = tmpFile('.jpg');
  writePNG(t3, og);
  sips(['-s', 'format', 'jpeg', '-s', 'formatOptions', '80', t3, '--out', t4]);
  fs.writeFileSync(path.join(OUT, 'og-image.jpg'), stripJpegMetadata(fs.readFileSync(t4)));
  fs.unlinkSync(t3); fs.unlinkSync(t4);

  for (const f of fs.readdirSync(OUT)) console.log('  brand/' + f, (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(1) + ' KB');
}

main();
