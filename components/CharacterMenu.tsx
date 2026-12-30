'use client';

import { useMemo, useState } from 'react';
import type { Graph } from '@/lib/types';
import type { Suggestion } from './search';

type Props = { graph: Graph; cameos: boolean; onPick: (kind: Suggestion['kind'], key: string) => void };

// A drop-down of every character, styled to match the site (native selects cannot be).
export default function CharacterMenu({ graph, cameos, onPick }: Props) {
  const [open, setOpen] = useState(false);
  const [byCount, setByCount] = useState(true);

  const rows = useMemo(() => graph.characters
    .map((c) => ({ id: c.id, label: c.name, count: c.titles.length + (cameos ? c.credits.length : 0) }))
    .filter((c) => c.count > 0)
    .sort((a, b) => (byCount ? b.count - a.count : 0) || a.label.localeCompare(b.label)), [graph, cameos, byCount]);

  const item = (kind: Suggestion['kind'], key: string, label: string, count?: number) => (
    <li key={kind + key}>
      <button onClick={() => { onPick(kind, key); setOpen(false); }} className="flex w-full justify-between gap-2 rounded px-2 py-0.5 text-left hover:bg-red-600">
        <span className="truncate">{label}</span>
        {count !== undefined && <span className="text-slate-400">{count}</span>}
      </button>
    </li>
  );
  const heading = (text: string) => <li className="px-2 pb-0.5 pt-2 text-xs uppercase tracking-wider text-red-400">{text}</li>;

  return (
    <div onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button onClick={() => setOpen(!open)} aria-expanded={open}
        className="flex w-full justify-between rounded-md border border-red-600/60 bg-slate-900 px-2 py-1 hover:border-red-500">
        Characters and teams <span>{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div className="mt-1 rounded-md border border-white/15 bg-slate-900">
          <div className="flex border-b border-white/10 text-xs">
            {[true, false].map((v) => (
              <button key={String(v)} onClick={() => setByCount(v)} aria-pressed={byCount === v}
                className={`flex-1 py-1 ${byCount === v ? 'bg-white/10 text-white' : 'text-slate-400'}`}>{v ? 'Most seen' : 'A–Z'}</button>
            ))}
          </div>
          <ul className="max-h-72 overflow-y-auto p-1">
            {heading('Teams')}
            {graph.teams.map((t) => item('team', t.name, t.name))}
            {heading('In two or more titles')}
            {rows.filter((c) => c.count > 1).map((c) => item('character', c.id, c.label, c.count))}
            {heading('In one title')}
            {rows.filter((c) => c.count === 1).map((c) => item('character', c.id, c.label))}
          </ul>
        </div>
      )}
    </div>
  );
}
