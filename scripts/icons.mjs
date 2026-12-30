// Draws the app icon (original art: the three strings joining title cards) and renders the PNG sizes.
import fs from 'node:fs';
import sharp from 'sharp';

const stars = [[60, 70], [430, 60], [470, 260], [40, 300], [130, 450], [390, 440], [250, 40], [330, 120], [90, 180]]
  .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 4 : 7}" fill="#fff" opacity="0.7"/>`).join('');
const card = (x, y, color, w = 82) =>
  `<rect x="${x - w / 2}" y="${y - w * 0.7}" width="${w}" height="${w * 1.4}" rx="10" fill="#0b1020" stroke="${color}" stroke-width="14"/>`;
const art = `
  <g fill="none" stroke-width="18" stroke-linecap="round">
    <path d="M122 150 Q 200 190 256 256" stroke="#38bdf8"/>
    <path d="M256 256 Q 340 200 390 160" stroke="#facc15"/>
    <path d="M256 256 Q 250 380 150 380" stroke="#ff3b3b"/>
    <path d="M256 256 Q 370 290 384 372" stroke="#ff3b3b"/>
  </g>
  ${card(122, 150, '#38bdf8')}${card(390, 160, '#facc15')}${card(150, 380, '#ff3b3b')}${card(384, 372, '#ff3b3b')}
  ${card(256, 256, '#e23636', 128)}`;
// `inset` shrinks the drawing for "maskable" icons, which phones crop to a circle or squircle.
const svg = (inset = 1, radius = 96) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${radius}" fill="#070818"/>${stars}
  <g transform="translate(256 256) scale(${inset}) translate(-256 -256)">${art}</g>
</svg>\n`;

const out = (p) => new URL(`../${p}`, import.meta.url);
fs.writeFileSync(out('app/icon.svg'), svg());
const png = (source, size, path) => sharp(Buffer.from(source), { density: 300 }).resize(size, size).png().toFile(out(path).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
await png(svg(1, 0), 180, 'app/apple-icon.png');
await png(svg(), 192, 'public/icon-192.png');
await png(svg(), 512, 'public/icon-512.png');
await png(svg(0.78, 0), 512, 'public/icon-maskable-512.png');
console.log('icons written');
