'use strict';
/*
 * Tiny image helpers using ONLY Node built-ins + macOS `sips`.
 *  - sips converts JPEG <-> BMP/PNG and resizes (good quality resampling).
 *  - We read 24/32-bit BMP, crop / recolour in plain JS, and write PNG with zlib.
 * Website by CODARC - https://codarc.com.np
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { execFileSync } = require('child_process');

function sips(args) {
  return execFileSync('sips', args, { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
}

function tmpFile(ext) {
  return path.join(os.tmpdir(), 'ton-' + process.pid + '-' + Math.random().toString(36).slice(2) + ext);
}

/** Decode any image sips understands to {width,height,data(RGBA Uint8Array)} */
function readImage(file) {
  const bmp = tmpFile('.bmp');
  sips(['-s', 'format', 'bmp', file, '--out', bmp]);
  const b = fs.readFileSync(bmp);
  fs.unlinkSync(bmp);
  if (b.toString('latin1', 0, 2) !== 'BM') throw new Error('Unexpected BMP header for ' + file);
  const dataOffset = b.readUInt32LE(10);
  const width = b.readInt32LE(18);
  let height = b.readInt32LE(22);
  const bpp = b.readUInt16LE(28);
  const topDown = height < 0;
  height = Math.abs(height);
  if (bpp !== 24 && bpp !== 32) throw new Error('Unsupported BMP depth ' + bpp);
  const bytes = bpp / 8;
  const stride = Math.floor((bpp * width + 31) / 32) * 4;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const srcRow = dataOffset + (topDown ? y : height - 1 - y) * stride;
    for (let x = 0; x < width; x++) {
      const s = srcRow + x * bytes;
      const d = (y * width + x) * 4;
      data[d] = b[s + 2];
      data[d + 1] = b[s + 1];
      data[d + 2] = b[s];
      data[d + 3] = 255;
    }
  }
  return { width, height, data };
}

function crop(img, x, y, w, h) {
  const out = new Uint8Array(w * h * 4);
  for (let r = 0; r < h; r++) {
    const s = ((y + r) * img.width + x) * 4;
    out.set(img.data.subarray(s, s + w * 4), r * w * 4);
  }
  return { width: w, height: h, data: out };
}

/** Bounding box of pixels darker than `threshold` (0-255 luminance). */
function inkBounds(img, threshold) {
  let minX = img.width, minY = img.height, maxX = -1, maxY = -1;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const i = (y * img.width + x) * 4;
      const lum = 0.299 * img.data[i] + 0.587 * img.data[i + 1] + 0.114 * img.data[i + 2];
      if (lum < threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { minX, minY, maxX, maxY };
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

/** Encode RGBA image as PNG (colour type 6). */
function encodePNG(img) {
  const { width, height, data } = img;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    Buffer.from(data.buffer, data.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function writePNG(file, img) {
  fs.writeFileSync(file, encodePNG(img));
}

/** Remove EXIF / XMP / IPTC / comments from a JPEG buffer (keeps ICC profile). */
function stripJpegMetadata(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return buf;
  const out = [buf.subarray(0, 2)];
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { out.push(buf.subarray(i)); break; }
    const marker = buf[i + 1];
    if (marker === 0xd9) { out.push(buf.subarray(i)); break; }
    if (marker === 0xda) { out.push(buf.subarray(i)); break; } // start of scan: rest is image data
    const len = buf.readUInt16BE(i + 2);
    const seg = buf.subarray(i, i + 2 + len);
    const drop = marker === 0xe1 || marker === 0xed || marker === 0xfe || (marker === 0xe0 && false);
    if (!drop) out.push(seg);
    i += 2 + len;
  }
  return Buffer.concat(out);
}

/** Read JPEG pixel size without decoding. */
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const m = buf[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  throw new Error('Not a readable JPEG');
}

/** Wrap PNG buffers as an .ico file (PNG-in-ICO). sizes = [{size, png}] */
function encodeICO(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  let offset = 6 + entries.length * 16;
  const dirs = [];
  const bodies = [];
  for (const e of entries) {
    const d = Buffer.alloc(16);
    d[0] = e.size >= 256 ? 0 : e.size;
    d[1] = e.size >= 256 ? 0 : e.size;
    d.writeUInt16LE(1, 4);
    d.writeUInt16LE(32, 6);
    d.writeUInt32LE(e.png.length, 8);
    d.writeUInt32LE(offset, 12);
    offset += e.png.length;
    dirs.push(d);
    bodies.push(e.png);
  }
  return Buffer.concat([header, ...dirs, ...bodies]);
}

module.exports = { sips, tmpFile, readImage, crop, inkBounds, encodePNG, writePNG, stripJpegMetadata, jpegSize, encodeICO };
