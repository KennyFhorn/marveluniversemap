// Draws the app icon and social sharing picture (original art: a storm, a hammer and an "M") and renders the PNGs.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const defs = `<defs>
  <radialGradient id="sky" cx="50%" cy="42%" r="70%">
    <stop offset="0" stop-color="#8b3ff0"/><stop offset="0.45" stop-color="#3b1478"/><stop offset="1" stop-color="#0a0520"/>
  </radialGradient>
  <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#eef1f8"/><stop offset="0.5" stop-color="#9aa1b5"/><stop offset="1" stop-color="#4b5066"/>
  </linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#f4e9ff"/><stop offset="1" stop-color="#c9a6ff"/>
  </linearGradient>
</defs>`;

// A bolt is a jagged line drawn three times: wide glow, color, white core.
const bolt = (d, w = 1) => `<g fill="none" stroke-linejoin="miter" stroke-linecap="round">
  <path d="${d}" stroke="#b46bff" stroke-width="${34 * w}" opacity="0.35"/>
  <path d="${d}" stroke="#d9a8ff" stroke-width="${16 * w}"/>
  <path d="${d}" stroke="#ffffff" stroke-width="${6 * w}"/>
</g>`;

const strikes = `
  ${bolt('M 300 -10 L 236 118 L 290 126 L 232 236')}
  ${bolt('M 40 90 L 130 160 L 108 196 L 196 250', 0.6)}
  ${bolt('M 490 120 L 396 176 L 424 210 L 318 262', 0.6)}
  ${bolt('M 60 450 L 138 392 L 124 364 L 204 318', 0.45)}`;

// Lettered by hand as a shape, on the top layer of the hammer head.
const letter = `<path d="M118 372 V150 H190 L256 254 L322 150 H394 V372 H334 V254 L278 338 H234 L178 254 V372 Z"
  fill="url(#gold)" stroke="#2a0a55" stroke-width="18" stroke-linejoin="round" paint-order="stroke"/>`;

const hammer = `<g transform="rotate(-20 256 270)">
  <rect x="232" y="290" width="48" height="178" rx="10" fill="#4a2c1d" stroke="#14080f" stroke-width="8"/>
  <path d="M232 320 L280 344 M232 356 L280 380 M232 392 L280 416 M232 428 L280 452" stroke="#8a5a36" stroke-width="12"/>
  <rect x="222" y="456" width="68" height="30" rx="12" fill="url(#steel)" stroke="#14080f" stroke-width="8"/>
  <path d="M112 156 L142 126 H370 L400 156 V276 L370 306 H142 L112 276 Z" fill="url(#steel)" stroke="#14080f" stroke-width="10"/>
  <path d="M142 126 V306 M370 126 V306" stroke="#2c3044" stroke-width="7"/>
  <g transform="translate(256 216) scale(0.56) translate(-256 -261)">${letter}</g>
</g>`;

const art = `${strikes}<g transform="translate(256 266) scale(1.08) translate(-256 -266)">${hammer}</g>`;
// `inset` shrinks the drawing for "maskable" icons, which phones crop to a circle or squircle.
const icon = (inset = 1, radius = 96) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}
  <clipPath id="edge"><rect width="512" height="512" rx="${radius}"/></clipPath>
  <g clip-path="url(#edge)"><rect width="512" height="512" fill="url(#sky)"/>
  <g transform="translate(256 256) scale(${inset}) translate(-256 -256)">${art}</g></g>
</svg>\n`;

// The wide card shown when the link is shared.
const share = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">${defs}
  <rect width="1200" height="630" fill="url(#sky)"/>
  ${bolt('M 90 -10 L 210 190 L 160 210 L 330 330')}
  ${bolt('M 1130 -10 L 990 200 L 1050 222 L 870 340')}
  ${bolt('M -10 520 L 170 440 L 150 410 L 340 350', 0.6)}
  ${bolt('M 1210 540 L 1040 450 L 1062 420 L 860 350', 0.6)}
  <g transform="translate(600 315) scale(1.18) translate(-256 -262)">${art}</g>
</svg>\n`;

const out = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const png = (source, width, height, path) => sharp(Buffer.from(source), { density: 200 }).resize(width, height).png().toFile(out(path));
fs.writeFileSync(out('app/icon.svg'), icon());
await png(icon(1, 0), 180, 180, 'app/apple-icon.png');
await png(icon(), 192, 192, 'public/icon-192.png');
await png(icon(), 512, 512, 'public/icon-512.png');
await png(icon(0.78, 0), 512, 512, 'public/icon-maskable-512.png');
await png(share, 1200, 630, 'app/opengraph-image.png');
await png(share, 1200, 630, 'app/twitter-image.png');
console.log('icons written');
