'use client';

import dynamic from 'next/dynamic';
import type { Graph } from '@/lib/types';

// The graph libraries need `window`, so the map only renders in the browser.
const UniverseMap = dynamic(() => import('./UniverseMap'), {
  ssr: false,
  loading: () => <div className="stars grid h-dvh place-items-center text-slate-400">Charting the universe…</div>,
});

export default function MapLoader({ graph }: { graph: Graph }) {
  return <UniverseMap graph={graph} />;
}
