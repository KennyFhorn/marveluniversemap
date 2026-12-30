'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { Kind, Link } from '@/lib/types';

/* "Gather": the chosen title and everything directly connected to it move into clear space,
   what leads to it on the left and where it leads on the right. Releasing sends every card home. */

type Node = { id: string; x?: number; y?: number; z?: number; fx?: number; fy?: number; fz?: number };
type Vec = { x: number; y: number; z: number };
type Home = Vec & { fx?: number; fy?: number; fz?: number };
type Options = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fg: React.RefObject<any>;
  nodes: Node[];
  links: Link[];
  saga: { before: string[]; after: string[] }; // more titles to bring along for the chosen one
  on: Record<Kind, boolean>;
  selected: string | null;
  flat: boolean;
  width: number;
  height: number;
  spread: React.RefObject<number>; // how far zooming has pulled the cards together
  onDragSelect: (id: string) => void;
};

const at = (n: Node): Vec => ({ x: n.x ?? 0, y: n.y ?? 0, z: n.z ?? 0 });
const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const place = (n: Node, p: Vec) => { n.x = n.fx = p.x; n.y = n.fy = p.y; n.z = n.fz = p.z; };

export function useGather({ fg, nodes, links, saga, on, selected, flat, width, height, spread, onDragSelect }: Options) {
  const homes = useRef(new Map<Node, Home>());
  const cluster = useRef<{ id: string; strings: string; offsets: Map<Node, Vec> } | null>(null);
  const frame = useRef(0);
  const strings = JSON.stringify([on, saga]);

  // Cards glide to their targets. Targets are functions so they can follow a card being dragged.
  const glide = useCallback((targets: Map<Node, () => Vec>, done?: () => void) => {
    cancelAnimationFrame(frame.current);
    const from = new Map([...targets.keys()].map((n) => [n, at(n)]));
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 600);
      const e = 1 - (1 - t) ** 3;
      for (const [n, target] of targets) {
        const a = from.get(n)!, b = target();
        place(n, { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, z: a.z + (b.z - a.z) * e });
      }
      if (t < 1) frame.current = requestAnimationFrame(step);
      else done?.();
    };
    frame.current = requestAnimationFrame(step);
  }, []);

  const release = useCallback(() => {
    if (!cluster.current) return;
    cluster.current = null;
    const saved = [...homes.current];
    glide(new Map(saved.map(([n, home]) => [n, () => home])), () => {
      for (const [n, home] of saved) Object.assign(n, { fx: home.fx, fy: home.fy, fz: home.fz });
      homes.current.clear();
    });
  }, [glide]);

  const gather = useCallback((id: string, dragged = false) => {
    const g = fg.current;
    const center = nodes.find((n) => n.id === id);
    if (!g || !center || center.x === undefined) return;

    // Remember where everything was, and hold it all still so only the cluster moves.
    if (homes.current.size === 0)
      for (const n of nodes) {
        homes.current.set(n, { ...at(n), fx: n.fx, fy: n.fy, fz: n.fz });
        if (!(dragged && n === center)) place(n, at(n));
      }

    const byId = new Map(nodes.map((n) => [n.id, n]));
    const live = links.filter((l) => on[l.kind]);
    const after = [...new Set(live.filter((l) => l.source === id).map((l) => l.target))];
    const before = [...new Set(live.filter((l) => l.target === id).map((l) => l.source))].filter((x) => !after.includes(x));
    // A dragged card only pulls its strings; the character's other titles join once it is selected.
    if (id === selected) {
      for (const x of saga.before) if (!after.includes(x) && !before.includes(x)) before.push(x);
      for (const x of saga.after) if (!after.includes(x) && !before.includes(x)) after.push(x);
    }

    // Lay out in screen terms (right, up), then convert to graph coordinates.
    const perColumn = Math.max(5, Math.ceil(Math.max(before.length, after.length) / 3));
    const layOut = (ids: string[], side: number) => ids.map((other, i) => {
      const column = Math.floor(i / perColumn);
      const inColumn = Math.min(perColumn, ids.length - column * perColumn);
      return { other, u: side * (85 + column * 45), v: ((inColumn - 1) / 2 - (i % perColumn)) * 58 };
    });
    const slots = [...layOut(before, -1), ...layOut(after, 1)];
    const halfW = Math.max(60, ...slots.map((s) => Math.abs(s.u) + 20));
    const halfH = Math.max(45, ...slots.map((s) => Math.abs(s.v) + 30));
    // Screen room left between the menu and the details panel.
    const pxHalfW = Math.max(170, (width - (width > 768 ? 620 : 0)) / 2);

    let right: Vec = { x: 1, y: 0, z: 0 };
    let up: Vec = { x: 0, y: flat ? -1 : 1, z: 0 };
    let middle: Vec;
    if (flat) {
      // 2D: use empty space just past the right edge of the map, and move the view there.
      const xs = [...homes.current.values()];
      middle = { x: Math.max(...xs.map((h) => h.x)) + halfW + 120, y: xs.reduce((sum, h) => sum + h.y, 0) / xs.length, z: 0 };
      if (dragged) middle = at(center);
      else {
        // On a narrow screen the details sheet covers the bottom, so the cluster sits higher.
        const narrow = width < 768;
        const zoom = Math.min(4, (height * (narrow ? 0.24 : 0.45)) / halfH, pxHalfW / halfW);
        g.centerAt(middle.x, middle.y + (narrow ? (height * 0.14) / zoom : 0), 700);
        g.zoom(zoom, 700);
      }
    } else {
      // 3D: bring the cluster forward, in front of the camera.
      const camera = g.camera();
      const axis = (x: number, y: number, z: number) => camera.position.clone().set(x, y, z).applyQuaternion(camera.quaternion);
      right = axis(1, 0, 0);
      up = axis(0, 1, 0);
      const forward = axis(0, 0, -1);
      const tan = Math.tan((camera.fov * Math.PI) / 360);
      const distance = Math.max(220, halfH / (tan * 0.85), (halfW * height) / (2 * tan * pxHalfW));
      middle = at(center);
      if (!dragged) {
        // Zooming may have pulled the map together: convert the spot in front of the camera into map coordinates.
        const point = camera.position.clone().add(forward.multiplyScalar(distance));
        const group = (center as { __threeObj?: { parent?: { worldToLocal: (v: typeof point) => unknown; updateMatrixWorld: () => void } } }).__threeObj?.parent;
        group?.updateMatrixWorld();
        group?.worldToLocal(point);
        middle = { x: point.x, y: point.y, z: point.z };
      }
    }

    const offsets = new Map<Node, Vec>();
    const s = flat ? 1 : spread.current;
    for (const { other, u: across, v: down } of slots) {
      const u = across / s, v = down / s;
      const n = byId.get(other);
      if (n) offsets.set(n, { x: right.x * u + up.x * v, y: right.y * u + up.y * v, z: right.z * u + up.z * v });
    }
    cluster.current = { id, strings, offsets };

    const targets = new Map<Node, () => Vec>();
    for (const [n, home] of homes.current) if (n !== center && !offsets.has(n)) targets.set(n, () => home);
    for (const [n, offset] of offsets) targets.set(n, () => add(at(center), offset));
    if (!dragged) targets.set(center, () => middle);
    glide(targets);
  }, [fg, nodes, links, saga, selected, on, flat, width, height, spread, strings, glide]);

  // A new layout or view replaces the cards, so anything saved about the old ones is stale.
  useEffect(() => {
    cancelAnimationFrame(frame.current);
    homes.current.clear();
    cluster.current = null;
  }, [nodes]);

  useEffect(() => {
    if (!selected) release();
    else if (cluster.current?.id !== selected || cluster.current.strings !== strings) gather(selected);
  }, [selected, strings, gather, release]);

  // Dragging a title pulls its connections along behind it.
  const onDrag = useCallback((node: Node) => {
    const c = cluster.current;
    const member = c && [...c.offsets.keys()].includes(node);
    if (!c || (c.id !== node.id && !member)) gather(node.id, true);
    else if (c.id === node.id) for (const [n, offset] of c.offsets) place(n, add(at(node), offset));
  }, [gather]);

  const onDragEnd = useCallback((node: Node) => {
    const c = cluster.current;
    if (!c) return;
    place(node, at(node));
    if (c.id === node.id) onDragSelect(node.id);
    else if (c.offsets.has(node)) {
      const center = nodes.find((n) => n.id === c.id)!;
      const p = at(node), q = at(center);
      c.offsets.set(node, { x: p.x - q.x, y: p.y - q.y, z: p.z - q.z });
    }
  }, [nodes, onDragSelect]);

  return { onDrag, onDragEnd };
}
