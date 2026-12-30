'use client';

import { useMemo, useState } from 'react';
import type { Graph, Title } from '@/lib/types';
import { borderColor } from './card';

type Row = Title & { characters: number; teases: number };
type Key = 'releaseOrder' | 'storyOrder' | 'title' | 'type' | 'universe' | 'released' | 'characters' | 'teases';

const COLUMNS: [Key, string][] = [
  ['releaseOrder', 'Release #'], ['storyOrder', 'Story #'], ['title', 'Title'], ['type', 'Type'],
  ['universe', 'Universe'], ['released', 'Released'], ['characters', 'Characters'], ['teases', 'Credit teases'],
];

type Props = { order: 'release' | 'story'; graph: Graph; only: Set<string> | null; onPick: (id: string) => void };

export default function TableView({ order, graph, only, onPick }: Props) {
  const [sort, setSort] = useState<{ key: Key; up: boolean }>({ key: order === 'story' ? 'storyOrder' : 'releaseOrder', up: true });

  // Counts only, so the table gives nothing away.
  const rows = useMemo<Row[]>(() => graph.nodes.map((n) => ({
    ...n,
    characters: graph.characters.filter((c) => c.titles.includes(n.id)).length,
    teases: graph.links.filter((l) => l.kind === 'credits' && l.source === n.id).length + graph.loose.filter((l) => l.from === n.id).length,
  })), [graph]);

  const sorted = rows.filter((r) => !only || only.has(r.id)).sort((a, b) => {
    const x = a[sort.key], y = b[sort.key];
    // Titles with no story number stay at the bottom either way.
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    const order = typeof x === 'number' ? x - (y as number) : String(x).localeCompare(String(y));
    return (sort.up ? order : -order) || a.releaseOrder - b.releaseOrder;
  });

  return (
    <div className="absolute inset-0 overflow-auto bg-[#03040c]/95 pb-6 pl-3 pr-3 pt-36 md:pl-72 md:pt-3">
      <table className="w-full min-w-[46rem] border-separate border-spacing-0 text-left">
        <thead>
          <tr>
            {COLUMNS.map(([key, label]) => {
              const active = sort.key === key;
              return (
                <th key={key} aria-sort={active ? (sort.up ? 'ascending' : 'descending') : 'none'} className="sticky top-0 border-b border-red-600 bg-slate-950 p-0">
                  <button onClick={() => setSort({ key, up: active ? !sort.up : true })} className="flex w-full items-center gap-1 whitespace-nowrap px-2 py-2 hover:bg-white/10">
                    {label}
                    <span aria-hidden className={active ? 'text-red-400' : 'text-slate-600'}>{active ? (sort.up ? '▲' : '▼') : '↕'}</span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.id} className="odd:bg-white/[0.03] hover:bg-red-950/40 [&>td]:border-b [&>td]:border-white/5 [&>td]:px-2 [&>td]:py-1">
              <td>{r.releaseOrder}</td>
              <td>{r.storyOrder ?? '—'}</td>
              <td>
                <button onClick={() => onPick(r.id)} title="Show on the map" className="flex items-center gap-2 text-left hover:text-sky-300">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.poster && <img src={r.poster} alt="" loading="lazy" className={`h-10 w-7 rounded object-cover ${r.posterKeep ? 'object-top' : ''}`} />}
                  <span className="border-l-4 pl-2" style={{ borderColor: borderColor(r) }}>{r.title}</span>
                </button>
              </td>
              <td className="capitalize">{r.type}</td>
              <td>{r.universe === 'mcu' ? 'MCU' : 'Other studios'}</td>
              <td className="whitespace-nowrap">{r.released}</td>
              <td>{r.characters}</td>
              <td>{r.teases}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
