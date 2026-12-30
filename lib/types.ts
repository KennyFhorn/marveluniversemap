export type Kind = 'release' | 'story' | 'credits' | 'crossover';

export type Title = {
  id: string; title: string; type: 'film' | 'series' | 'special'; universe: 'mcu' | 'legacy';
  released: string; releaseOrder: number; storyOrder: number | null; storyEstimated: boolean;
  imdb: string | null; wiki: string; poster: string | null;
};
export type Link = { source: string; target: string; kind: Kind; slot?: string; text?: string; theory?: boolean; oneSource?: boolean };
export type Loose = { from: string; slot: string; text: string };
export type Graph = { nodes: Title[]; links: Link[]; loose: Loose[] };
