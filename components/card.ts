import type { Title } from '@/lib/types';

export const CARD_W = 200;
export const CARD_H = 330;
const BORDER = { film: '#e23636', series: '#38bdf8', special: '#c084fc', legacy: '#94a3b8' };

export const borderColor = (n: Title) => (n.universe === 'legacy' ? BORDER.legacy : BORDER[n.type]);

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines.length - 1;
    if (last >= 0 && ctx.measureText(`${lines[last]} ${word}`).width <= width) lines[last] += ` ${word}`;
    else lines.push(word);
  }
  return lines.slice(0, 3);
}

// Draws one thumbnail card. Used as a sprite texture in 3D and drawn directly in 2D.
export function drawCard(canvas: HTMLCanvasElement, n: Title, image: HTMLImageElement | null, badge: number | null) {
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0b1020';
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  if (image) {
    // Posters fill the art area; wide logo art is fitted inside it so nothing is cut off.
    const srcH = image.height * (n.posterKeep ?? 1);
    const fill = image.width < srcH ? Math.max : Math.min;
    // Fitted logos stay clear of the border.
    const scale = fill((fill === Math.min ? CARD_W - 24 : CARD_W) / image.width, 264 / srcH);
    const w = image.width * scale, h = srcH * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, CARD_W, 264);
    ctx.clip();
    ctx.drawImage(image, 0, 0, image.width, srcH, (CARD_W - w) / 2, (264 - h) / 2, w, h);
    ctx.restore();
  } else {
    ctx.fillStyle = borderColor(n);
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px system-ui';
    wrap(ctx, n.title, 170).forEach((line, i) => ctx.fillText(line, CARD_W / 2, 110 + i * 32));
  }

  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px system-ui';
  wrap(ctx, n.title, 184).forEach((line, i) => ctx.fillText(line, CARD_W / 2, 284 + i * 19));

  ctx.strokeStyle = borderColor(n);
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, CARD_W - 8, CARD_H - 8);

  if (badge) {
    ctx.fillStyle = borderColor(n);
    ctx.fillRect(0, 0, 58, 36);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px system-ui';
    ctx.fillText(String(badge), 29, 26);
  }
}
