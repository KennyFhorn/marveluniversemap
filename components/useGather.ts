'use client';

import { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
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
  stars: React.RefObject<THREE.Object3D | null>;
  onDragSelect: (id: string) => void;
};

/* In 3D the gathered cards stay put in space and the camera turns, slides and zooms around them.
   Everything else is moved along with the camera, so on screen the backdrop holds still. */
type View = {
  controls: Controls;
  seenFrom: THREE.Matrix4; // where the camera was when the backdrop froze
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  up: THREE.Vector3;
  target: THREE.Vector3;
  panSpeed: number;
  screen: Screen;
  turn: number; // what rotation speed was multiplied by
  backdrop: Map<Node, Vec>;
};
type Screen = { width: number; height: number };
type Controls = {
  target: THREE.Vector3; panSpeed: number; rotateSpeed: number; screen: Screen;
  staticMoving: boolean; dynamicDampingFactor: number;
};
type Sprite = Node & { __threeObj?: THREE.Object3D };

// The movement the camera has made since the backdrop froze.
function travel(camera: THREE.Camera, view: View) {
  camera.updateMatrixWorld();
  return camera.matrixWorld.clone().multiply(view.seenFrom.clone().invert());
}

// Applies a movement made in the scene to a position in the cards' own coordinates.
function carry(n: Node, p: Vec, movement: THREE.Matrix4): Vec {
  const group = (n as Sprite).__threeObj?.parent;
  group?.updateMatrixWorld();
  const v = new THREE.Vector3(p.x, p.y, p.z);
  group?.localToWorld(v);
  v.applyMatrix4(movement);
  group?.worldToLocal(v);
  return { x: v.x, y: v.y, z: v.z };
}

const at = (n: Node): Vec => ({ x: n.x ?? 0, y: n.y ?? 0, z: n.z ?? 0 });
const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const place = (n: Node, p: Vec) => { n.x = n.fx = p.x; n.y = n.fy = p.y; n.z = n.fz = p.z; };
// Moves the card now as well: waiting for the next engine step leaves it a frame behind the camera.
const shift = (n: Node, p: Vec) => { place(n, p); (n as Sprite).__threeObj?.position.set(p.x, p.y, p.z); };

export function useGather({ fg, nodes, links, saga, on, selected, flat, width, height, spread, stars, onDragSelect }: Options) {
  const homes = useRef(new Map<Node, Home>());
  const cluster = useRef<{ id: string; strings: string; offsets: Map<Node, Vec> } | null>(null);
  const view = useRef<View | null>(null);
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
      const held = view.current;
      const movement = held && travel(fg.current.camera(), held);
      for (const [n, target] of targets) {
        const a = from.get(n)!, b = target();
        const p = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, z: a.z + (b.z - a.z) * e };
        place(n, movement && held.backdrop.has(n) ? carry(n, p, movement) : p);
      }
      if (t < 1) frame.current = requestAnimationFrame(step);
      else done?.();
    };
    frame.current = requestAnimationFrame(step);
  }, [fg]);

  // Freeze the backdrop and turn the camera's pivot to the chosen title, "depth" straight ahead.
  const hold = useCallback((members: Set<Node>, depth: number) => {
    const camera: THREE.PerspectiveCamera = fg.current.camera(), controls: Controls = fg.current.controls();
    camera.updateMatrixWorld();
    view.current = {
      controls,
      seenFrom: camera.matrixWorld.clone(),
      position: camera.position.clone(),
      quaternion: camera.quaternion.clone(),
      up: camera.up.clone(),
      target: controls.target.clone(),
      panSpeed: Math.abs(controls.panSpeed),
      screen: { width: controls.screen.width, height: controls.screen.height },
      turn: height / controls.screen.width,
      backdrop: new Map([...homes.current].filter(([n]) => !members.has(n))),
    };
    // The pivot stays on the line of sight, so nothing jumps.
    controls.target.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(depth));
    // Sliding keeps up with the pointer or finger. The controls never learn the real screen size, so give it
    // to them (square, so both directions match) and keep spinning as quick as before. A coasting slide adds
    // up to 1 / damping times the drag.
    controls.screen.width = controls.screen.height = height;
    controls.rotateSpeed *= view.current.turn;
    const coast = controls.staticMoving ? 1 : controls.dynamicDampingFactor;
    controls.panSpeed = Math.sign(controls.panSpeed || 1) * coast * 2 * Math.tan((camera.fov * Math.PI) / 360);
  }, [fg, height]);

  // Puts the camera back where it was, taking the cards with it so nothing jumps on screen.
  const unwind = useCallback(() => {
    const held = view.current;
    if (!held) return;
    view.current = null;
    stars.current?.position.set(0, 0, 0);
    stars.current?.quaternion.identity();
    const g = fg.current;
    if (g?.controls?.() !== held.controls) return; // that 3D view is gone
    const back = travel(g.camera(), held).invert();
    for (const n of homes.current.keys()) shift(n, carry(n, at(n), back));
    g.camera().position.copy(held.position);
    g.camera().quaternion.copy(held.quaternion);
    g.camera().up.copy(held.up);
    held.controls.target.copy(held.target);
    held.controls.panSpeed = Math.sign(held.controls.panSpeed) * held.panSpeed;
    held.controls.rotateSpeed /= held.turn;
    Object.assign(held.controls.screen, held.screen);
  }, [fg, stars]);

  const release = useCallback(() => {
    if (!cluster.current) return;
    cluster.current = null;
    unwind();
    const saved = [...homes.current];
    glide(new Map(saved.map(([n, home]) => [n, () => home])), () => {
      for (const [n, home] of saved) Object.assign(n, { fx: home.fx, fy: home.fy, fz: home.fz });
      homes.current.clear();
    });
  }, [glide, unwind]);

  const gather = useCallback((id: string, dragged = false) => {
    const g = fg.current;
    const center = nodes.find((n) => n.id === id);
    if (!g || !center || center.x === undefined) return;
    unwind(); // choosing another title starts again from the unturned view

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
    let middle: Vec = at(center);
    let distance = 0;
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
      const tan = Math.tan((camera.fov * Math.PI) / 360);
      distance = Math.max(220, halfH / (tan * 0.85), (halfW * height) / (2 * tan * pxHalfW));
    }

    const offsets = new Map<Node, Vec>();
    const scale = flat ? 1 : spread.current;
    for (const { other, u: across, v: down } of slots) {
      const u = across / scale, v = down / scale;
      const n = byId.get(other);
      if (n) offsets.set(n, { x: right.x * u + up.x * v, y: right.y * u + up.y * v, z: right.z * u + up.z * v });
    }
    cluster.current = { id, strings, offsets };

    const targets = new Map<Node, () => Vec>();
    for (const [n, home] of homes.current) if (n !== center && !offsets.has(n)) targets.set(n, () => home);
    if (flat || dragged) {
      for (const [n, offset] of offsets) targets.set(n, () => add(at(center), offset));
      if (!dragged) targets.set(center, () => middle);
    } else {
      // Fixed spots in front of the camera as it is now.
      const camera = g.camera(), group = (center as Sprite).__threeObj?.parent;
      camera.updateMatrixWorld();
      group?.updateMatrixWorld();
      const spot = (u: number, v: number): Vec => {
        const p = camera.localToWorld(new THREE.Vector3(u, v, -distance));
        group?.worldToLocal(p);
        return { x: p.x, y: p.y, z: p.z };
      };
      const spots = new Map<Node, Vec>([[center, spot(0, 0)]]);
      for (const { other, u, v } of slots) {
        const n = byId.get(other);
        if (n) spots.set(n, spot(u, v));
      }
      for (const [n, p] of spots) targets.set(n, () => p);
      hold(new Set(spots.keys()), distance);
    }
    glide(targets);
  }, [fg, nodes, links, saga, selected, on, flat, width, height, spread, strings, glide, hold, unwind]);

  // A new layout or view replaces the cards, so anything saved about the old ones is stale.
  useEffect(() => {
    cancelAnimationFrame(frame.current);
    unwind();
    homes.current.clear();
    cluster.current = null;
  }, [nodes, unwind]);

  useEffect(() => {
    if (!selected) release();
    else if (cluster.current?.id !== selected || cluster.current.strings !== strings) gather(selected);
  }, [selected, strings, gather, release]);

  // Hold the backdrop and the stars still as the camera turns, zooms or slides.
  useEffect(() => {
    const controls = flat ? null : fg.current?.controls();
    if (!controls) return;
    const follow = () => {
      const held = view.current;
      if (!held) return;
      const movement = travel(fg.current.camera(), held);
      for (const [n, home] of held.backdrop) shift(n, carry(n, home, movement));
      stars.current?.position.setFromMatrixPosition(movement);
      stars.current?.quaternion.setFromRotationMatrix(movement);
    };
    controls.addEventListener('change', follow);
    return () => controls.removeEventListener('change', follow);
  }, [fg, nodes, flat, stars]);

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
    const center = nodes.find((n) => n.id === c.id)!;
    if (c.id === node.id) {
      if (!flat) c.strings = ''; // in 3D a dropped title comes up front, the same as a clicked one
      onDragSelect(node.id);
    } else if (c.offsets.has(node)) {
      const p = at(node), q = at(center);
      c.offsets.set(node, { x: p.x - q.x, y: p.y - q.y, z: p.z - q.z });
    }
  }, [flat, nodes, onDragSelect]);

  return { onDrag, onDragEnd };
}
