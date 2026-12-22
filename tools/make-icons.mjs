#!/usr/bin/env node
// Renders the app icons (bold "CS" monogram on the brand gradient) with no packages:
// shapes are signed-distance strokes, anti-aliased by 4x4 supersampling, written as raw PNG via zlib.
// Usage: node tools/make-icons.mjs   -> assets/icons/{icon-192,icon-512,maskable-512,apple-touch-icon}.png + icon.svg
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'assets/icons');
fs.mkdirSync(outDir, { recursive: true });

const C1 = [0x7c, 0x9c, 0xff], C2 = [0xe8, 0x79, 0xf9], INK = [0x0b, 0x0e, 0x14];
const D = Math.PI / 180;
// Glyph geometry in a 0..1 box. Each arc: centre, radius, start/end angle (deg, y down, sweep from a0 to a1).
const STROKE = 0.085;
const GLYPH = [
  { cx: 0.36, cy: 0.5, r: 0.15, a0: 45, a1: 315 },          // C: ring open on the right
  { cx: 0.70, cy: 0.5 - 0.085, r: 0.085, a0: -30, a1: -270 }, // S top bowl: upper right, over the top, down the left
  { cx: 0.70, cy: 0.5 + 0.085, r: 0.085, a0: -90, a1: 150 }   // S lower bowl: from its top, round the right, to lower left
];

function arcDist(px, py, a) {
  const lo = Math.min(a.a0, a.a1) * D, hi = Math.max(a.a0, a.a1) * D;
  let t = Math.atan2(py - a.cy, px - a.cx);
  // bring t into [lo, lo + 2pi)
  while (t < lo) t += 2 * Math.PI;
  while (t >= lo + 2 * Math.PI) t -= 2 * Math.PI;
  if (t <= hi) return Math.abs(Math.hypot(px - a.cx, py - a.cy) - a.r);
  const e = ang => Math.hypot(px - (a.cx + a.r * Math.cos(ang)), py - (a.cy + a.r * Math.sin(ang)));
  return Math.min(e(lo), e(hi));
}
const inGlyph = (x, y) => GLYPH.some(a => arcDist(x, y, a) <= STROKE / 2);

function roundedRectInside(x, y, rad) { // unit square with corner radius rad
  const cx = Math.min(Math.max(x, rad), 1 - rad), cy = Math.min(Math.max(y, rad), 1 - rad);
  return Math.hypot(x - cx, y - cy) <= rad;
}

// opts.radius: corner radius (0 = full bleed); opts.scale: glyph scale around the centre (maskable safe zone)
function render(size, { radius = 0, scale = 1 } = {}) {
  const SS = 4, raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      let cover = 0, ink = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const u = (x + (sx + .5) / SS) / size, v = (y + (sy + .5) / SS) / size;
        if (radius && !roundedRectInside(u, v, radius)) continue;
        cover++;
        if (inGlyph((u - .5) / scale + .5, (v - .5) / scale + .5)) ink++;
      }
      const t = (x + y) / (2 * size); // 135deg gradient, like the site's brand mark
      const bg = C1.map((c, i) => c + (C2[i] - c) * t);
      const k = cover ? ink / cover : 0;
      const o = y * (size * 4 + 1) + 1 + x * 4;
      for (let i = 0; i < 3; i++) raw[o + i] = Math.round(bg[i] * (1 - k) + INK[i] * k);
      raw[o + 3] = Math.round(cover / (SS * SS) * 255);
    }
  }
  return png(size, size, raw);
}

const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, raw) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0; // 8-bit RGBA
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

function svg() {
  const p = a => {
    const pt = ang => [(a.cx + a.r * Math.cos(ang * D)) * 512, (a.cy + a.r * Math.sin(ang * D)) * 512].map(n => n.toFixed(1));
    const [x0, y0] = pt(a.a0), [x1, y1] = pt(a.a1), sweep = a.a1 > a.a0 ? 1 : 0, large = Math.abs(a.a1 - a.a0) > 180 ? 1 : 0;
    return `M${x0} ${y0}A${(a.r * 512).toFixed(1)} ${(a.r * 512).toFixed(1)} 0 ${large} ${sweep} ${x1} ${y1}`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c9cff"/><stop offset="1" stop-color="#e879f9"/></linearGradient></defs>` +
    `<rect width="512" height="512" rx="112" fill="url(#g)"/><path d="${GLYPH.map(p).join('')}" fill="none" stroke="#0b0e14" stroke-width="${(STROKE * 512).toFixed(1)}" stroke-linecap="round"/></svg>\n`;
}

const jobs = [
  ['icon-192.png', 192, { radius: 0.22 }],
  ['icon-512.png', 512, { radius: 0.22 }],
  ['maskable-512.png', 512, { radius: 0, scale: 0.78 }], // content inside the 80% safe circle
  ['apple-touch-icon.png', 180, { radius: 0, scale: 0.92 }] // iOS rounds the corners itself and dislikes transparency
];
for (const [name, size, o] of jobs) { fs.writeFileSync(path.join(outDir, name), render(size, o)); console.log('wrote assets/icons/' + name); }
fs.writeFileSync(path.join(outDir, 'icon.svg'), svg()); console.log('wrote assets/icons/icon.svg');
