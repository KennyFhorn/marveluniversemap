'use client';

import { useState } from 'react';
import type { Graph, Title } from '@/lib/types';

type Props = { title: Title; graph: Graph; spoilers: boolean; onPick: (id: string) => void; onCharacter: (id: string) => void; onClose: () => void };
type Tease = { key: string; other: string | null; text: string; slot: string; theory?: boolean; oneSource?: boolean };
const SLOT: Record<string, string> = { mid: 'mid-credits', end: 'after the full credits', both: 'mid and end credits' };

export default function Panel({ title, graph, spoilers, onPick, onCharacter, onClose }: Props) {
  const [revealed, setRevealed] = useState(false);
  const show = spoilers || revealed;
  const name = (id: string) => graph.nodes.find((n) => n.id === id)?.title ?? id;
  const credits = graph.links.filter((l) => l.kind === 'credits');

  const out: Tease[] = [
    ...credits.filter((l) => l.source === title.id).map((l) => ({ key: l.target, other: l.target, text: l.text!, slot: l.slot!, theory: l.theory, oneSource: l.oneSource })),
    ...graph.loose.filter((l) => l.from === title.id).map((l) => ({ key: l.text, other: null, text: l.text, slot: l.slot })),
  ];
  const into: Tease[] = credits.filter((l) => l.target === title.id)
    .map((l) => ({ key: l.source, other: l.source, text: l.text!, slot: l.slot!, theory: l.theory, oneSource: l.oneSource }));
  const crossovers = graph.links.filter((l) => l.kind === 'crossover' && (l.source === title.id || l.target === title.id));

  const chip = (id: string) => (
    <button onClick={() => onPick(id)} className="font-semibold text-sky-300 hover:underline">{name(id)}</button>
  );

  const list = (heading: string, arrow: string, items: Tease[]) => items.length > 0 && (
    <section>
      <h3 className="mb-1 text-xs uppercase tracking-wider text-red-400">{heading}</h3>
      <ul className="space-y-2">
        {items.map((t) => (
          <li key={t.key} className="rounded-md bg-white/5 p-2">
            <div>
              {show ? <>{arrow} {t.other ? chip(t.other) : <span className="text-slate-400">Loose thread (not tied up yet)</span>}</> : 'Hidden tease'}
              {show && t.theory && <span className="ml-1 rounded bg-amber-500/20 px-1 text-xs text-amber-300">theory</span>}
              {show && t.oneSource && <span className="ml-1 rounded bg-amber-500/20 px-1 text-xs text-amber-300">one source</span>}
            </div>
            <p className="text-slate-300">{show ? t.text : `A scene ${SLOT[t.slot]}.`}</p>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <aside className="absolute bottom-3 right-3 top-auto flex max-h-[38dvh] w-[calc(100vw-1.5rem)] flex-col gap-3 overflow-y-auto rounded-xl border border-white/10 bg-slate-950/90 p-3 backdrop-blur md:top-3 md:max-h-none md:w-80">
      <div className="flex gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {title.poster && <img src={title.poster} alt="" className={`w-24 shrink-0 rounded ${title.posterKeep ? 'h-28 object-cover object-top' : 'h-32 object-contain'}`} />}
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold leading-tight">{title.title}</h2>
          <p className="text-slate-400">{title.type} · {title.released}</p>
          <p>Release #{title.releaseOrder}</p>
          <p>{title.storyOrder ? `Story #${title.storyOrder}${title.storyEstimated ? ' (estimated)' : ''}` : 'Separate universe'}</p>
          <p className="mt-1 space-x-3">
            {title.imdb && <a href={`https://www.imdb.com/title/${title.imdb}/`} target="_blank" rel="noreferrer" className="text-yellow-300 hover:underline">IMDb</a>}
            <a href={title.wiki} target="_blank" rel="noreferrer" className="text-sky-300 hover:underline">Wikipedia</a>
          </p>
        </div>
        <button onClick={onClose} aria-label="Close" className="self-start rounded px-2 text-lg hover:bg-white/10">×</button>
      </div>

      <section>
        <h3 className="mb-1 text-xs uppercase tracking-wider text-slate-400">Characters</h3>
        <div className="flex flex-wrap gap-1">
          {graph.characters.filter((c) => c.titles.includes(title.id) || (show && c.credits.includes(title.id))).map((c) => (
            <button key={c.id} onClick={() => onCharacter(c.id)} className="rounded bg-white/10 px-1.5 text-xs hover:bg-red-600">
              {c.name}{c.credits.includes(title.id) && <span className="text-red-300"> (end credits)</span>}
            </button>
          ))}
        </div>
      </section>

      {!show && (out.length > 0 || into.length > 0 || crossovers.length > 0) && (
        <button onClick={() => setRevealed(true)} className="rounded-md bg-red-600 py-1 font-semibold hover:bg-red-500">
          Spoiler alert: reveal connections
        </button>
      )}
      {list('Its end credits tease', '→', out)}
      {list('Teased by the end credits of', '←', into)}
      {show && crossovers.length > 0 && (
        <section>
          <h3 className="mb-1 text-xs uppercase tracking-wider text-violet-300">Multiverse crossovers</h3>
          <ul className="space-y-1">
            {crossovers.map((l) => (
              <li key={l.source + l.target}>{chip(l.source === title.id ? l.target : l.source)}: <span className="text-slate-300">{l.text}</span></li>
            ))}
          </ul>
        </section>
      )}
      {out.length === 0 && into.length === 0 && <p className="text-slate-500">No end-credit teases recorded for this title.</p>}
    </aside>
  );
}
