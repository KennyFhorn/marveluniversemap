import type { Title } from '@/lib/types';

export type LayoutName = 'web' | 'spiral' | 'layers';
export type Order = 'release' | 'story';
type Pos = { x: number; y: number; z: number };

// Fixed positions for the two structured views; the "web" view lets the physics engine decide.
export function positions(nodes: Title[], layout: LayoutName, order: Order): Map<string, Pos> {
  const out = new Map<string, Pos>();
  if (layout === 'web') return out;
  const key = (n: Title) => (order === 'story' ? (n.storyOrder ?? 1000 + n.releaseOrder) : n.releaseOrder);
  const sorted = [...nodes].sort((a, b) => key(a) - key(b));

  if (layout === 'spiral') {
    sorted.forEach((n, i) => {
      const angle = i * 0.36;
      const radius = 150 + i * 3.2;
      out.set(n.id, { x: Math.cos(angle) * radius, y: (sorted.length / 2 - i) * 9, z: Math.sin(angle) * radius });
    });
    return out;
  }

  // Three depth layers: films in front, series and specials in the middle, other-studio films at the back.
  const layer = (n: Title) => (n.universe === 'legacy' ? 2 : n.type === 'film' ? 0 : 1);
  for (const depth of [0, 1, 2]) {
    const row = sorted.filter((n) => layer(n) === depth);
    const cols = 9;
    const rows = Math.ceil(row.length / cols);
    row.forEach((n, i) => {
      const r = Math.floor(i / cols);
      const c = r % 2 ? cols - 1 - (i % cols) : i % cols; // snake, so the chain stays short
      out.set(n.id, { x: (c - (cols - 1) / 2) * 75, y: ((rows - 1) / 2 - r) * 105, z: (1 - depth) * 260 });
    });
  }
  return out;
}
