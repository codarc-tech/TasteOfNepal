#!/usr/bin/env node
'use strict';
/*
 * Minimal TTF -> WOFF2 converter (Node built-ins only). Tables are stored untransformed
 * (WOFF2 "null transform" for glyf/loca) and compressed with Brotli, so there is no external tool.
 *   node tools/ttf2woff2.js input.ttf output.woff2
 * Website by CODARC - https://codarc.com.np
 */
const fs = require('fs');
const zlib = require('zlib');
const KNOWN = ['cmap','head','hhea','hmtx','maxp','name','OS/2','post','cvt ','fpgm','glyf','loca','prep','CFF ','VORG','EBDT','EBLC','gasp','hdmx','kern','LTSH','PCLT','VDMX','vhea','vmtx','BASE','GDEF','GPOS','GSUB','EBSC','JSTF','MATH','CBDT','CBLC','COLR','CPAL','SVG ','sbix','acnt','avar','bdat','bloc','bsln','cvar','fdsc','feat','fmtx','fvar','gvar','hsty','just','lcar','mort','morx','opbd','prop','trak','Zapf','Silf','Glat','Gloc','Feat','Sill'];

function base128(n) {
  const out = [];
  do { out.unshift(n & 0x7f); n = Math.floor(n / 128); } while (n > 0);
  for (let i = 0; i < out.length - 1; i++) out[i] |= 0x80;
  return Buffer.from(out);
}

function convert(ttf) {
  const flavor = ttf.readUInt32BE(0);
  const n = ttf.readUInt16BE(4);
  const tables = [];
  for (let i = 0; i < n; i++) {
    const o = 12 + i * 16;
    const tag = ttf.toString('latin1', o, o + 4);
    const off = ttf.readUInt32BE(o + 8), len = ttf.readUInt32BE(o + 12);
    tables.push({ tag, data: ttf.subarray(off, off + len) });
  }
  tables.sort((a, b) => (a.tag < b.tag ? -1 : 1));
  const dir = [];
  let sfntSize = 12 + 16 * n;
  for (const t of tables) {
    const idx = KNOWN.indexOf(t.tag);
    let flags = idx >= 0 ? idx : 63;
    if (t.tag === 'glyf' || t.tag === 'loca') flags |= 3 << 6; // null transform
    dir.push(Buffer.from([flags]));
    if (idx < 0) dir.push(Buffer.from(t.tag, 'latin1'));
    dir.push(base128(t.data.length));
    sfntSize += (t.data.length + 3) & ~3;
  }
  const compressed = zlib.brotliCompressSync(Buffer.concat(tables.map((t) => t.data)), {
    params: {
      [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_FONT,
      [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
      [zlib.constants.BROTLI_PARAM_SIZE_HINT]: ttf.length,
    },
  });
  const dirBuf = Buffer.concat(dir);
  let total = 48 + dirBuf.length + compressed.length;
  const padded = (total + 3) & ~3;
  const h = Buffer.alloc(48);
  h.writeUInt32BE(0x774f4632, 0);
  h.writeUInt32BE(flavor, 4);
  h.writeUInt32BE(padded, 8);
  h.writeUInt16BE(n, 12);
  h.writeUInt32BE(sfntSize, 16);
  h.writeUInt32BE(compressed.length, 20);
  h.writeUInt16BE(1, 24);
  return Buffer.concat([h, dirBuf, compressed, Buffer.alloc(padded - total)]);
}

if (require.main === module) {
  const [, , input, output] = process.argv;
  if (!input || !output) { console.error('usage: node ttf2woff2.js in.ttf out.woff2'); process.exit(1); }
  const out = convert(fs.readFileSync(input));
  fs.writeFileSync(output, out);
  console.log(output, (out.length / 1024).toFixed(0) + ' KB');
}
module.exports = { convert };
