'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CARD_H, CARD_W } from './card';

/* As the camera moves in, the cards are drawn closer together while staying the same size,
   so a close-up view holds more titles. */

const CLOSEST = 0.45; // cards end up at 45% of their normal spacing

type Options = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fg: React.RefObject<any>;
  nodes: object[];
  active: boolean;
  frozen: boolean;
};
type Placed = { __threeObj?: THREE.Object3D; x?: number; y?: number; z?: number };

export function useZoomPull({ fg, nodes, active, frozen }: Options) {
  const spread = useRef(1);

  useEffect(() => {
    const g = active ? fg.current : null;
    if (!g) return;
    const controls = g.controls();
    const apply = () => {
      // A gathered cluster is already laid out for reading, so leave it alone.
      const group = (nodes[0] as Placed | undefined)?.__threeObj?.parent;
      if (frozen || !group) return;
      // Measured from the cards' own positions, which the scaling below does not change.
      const radius = Math.max(...(nodes as Placed[]).map((n) => Math.hypot(n.x ?? 0, n.y ?? 0, n.z ?? 0)));
      if (!radius) return;
      const framed = radius / Math.tan((g.camera().fov * Math.PI) / 360); // distance that fits the whole map
      const s = THREE.MathUtils.clamp(g.camera().position.distanceTo(controls.target) / framed, CLOSEST, 1);
      spread.current = s;
      // Pull toward the point being looked at, and keep every card its usual size.
      group.scale.setScalar(s);
      group.position.copy(controls.target).multiplyScalar(1 - s);
      for (const n of nodes as Placed[]) n.__threeObj?.scale.set(30 / s, (30 * CARD_H) / CARD_W / s, 1);
    };
    controls.addEventListener('change', apply);
    return () => controls.removeEventListener('change', apply);
  }, [fg, nodes, active, frozen]);

  return spread;
}
