import type { Character, Graph } from '@/lib/types';

export const norm = (s: string) => s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');

export type Filter = { label: string; titles: Set<string>; creditOnly: Set<string> };
export type Suggestion = { kind: 'team' | 'character' | 'actor' | 'title'; key: string; label: string; count: number };

const titlesOf = (c: Character, cameos: boolean) => (cameos ? [...c.titles, ...c.credits] : c.titles);

// Everything one suggestion lights up.
export function filterFor(graph: Graph, kind: Suggestion['kind'], key: string, cameos: boolean): Filter {
  if (kind === 'title') {
    const title = graph.nodes.find((n) => n.id === key)!;
    return { label: title.title, titles: new Set([key]), creditOnly: new Set() };
  }
  const team = kind === 'team' ? graph.teams.find((t) => t.name === key) : undefined;
  const people = graph.characters.filter((c) =>
    kind === 'team' ? team!.members.includes(c.id) : kind === 'actor' ? c.actors.includes(key) : c.id === key);
  const full = new Set(people.flatMap((c) => c.titles));
  const titles = new Set(people.flatMap((c) => titlesOf(c, cameos)));
  const label = kind === 'character' ? [people[0].name, ...people[0].aliases.slice(0, 1)].join(' / ') : key;
  return { label, titles, creditOnly: new Set([...titles].filter((t) => !full.has(t))) };
}

// Free text: matches titles, characters and their other names, teams, actors, type and year.
export function search(graph: Graph, query: string, cameos: boolean): { filter: Filter; suggestions: Suggestion[] } | null {
  const q = norm(query);
  if (q.length < 2) return null;
  const has = (s: string) => norm(s).includes(q);
  const found: Suggestion[] = [];
  for (const t of graph.teams) if (has(t.name)) found.push({ kind: 'team', key: t.name, label: t.name, count: 0 });
  for (const c of graph.characters)
    if ([c.name, ...c.aliases].some(has)) found.push({ kind: 'character', key: c.id, label: [c.name, ...c.aliases.slice(0, 1)].join(' / '), count: 0 });
  for (const a of new Set(graph.characters.flatMap((c) => c.actors))) if (has(a)) found.push({ kind: 'actor', key: a, label: a, count: 0 });
  for (const n of graph.nodes)
    if (has(n.title) || n.released.startsWith(q) || norm(n.type) === q) found.push({ kind: 'title', key: n.id, label: n.title, count: 0 });

  const titles = new Set<string>();
  const full = new Set<string>();
  for (const s of found) {
    const f = filterFor(graph, s.kind, s.key, cameos);
    s.count = f.titles.size;
    for (const id of f.titles) {
      titles.add(id);
      if (!f.creditOnly.has(id)) full.add(id);
    }
  }
  // Names that start with what was typed come first, then the most widely seen.
  const starts = (s: Suggestion) => (norm(s.label).startsWith(q) ? 0 : 1);
  found.sort((a, b) => starts(a) - starts(b) || b.count - a.count);
  return { filter: { label: `“${query.trim()}”`, titles, creditOnly: new Set([...titles].filter((t) => !full.has(t))) }, suggestions: found };
}
