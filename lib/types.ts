export type Kind = 'release' | 'story' | 'credits' | 'crossover' | 'follows';

export type Title = {
  id: string; title: string; type: 'film' | 'series' | 'special'; universe: 'mcu' | 'legacy';
  released: string; releaseOrder: number; storyOrder: number | null; storyEstimated: boolean;
  imdb: string | null; wiki: string; poster: string | null;
  posterKeep?: number; // share of the poster's height to show, from the top
};
export type Link = { source: string; target: string; kind: Kind; slot?: string; text?: string; theory?: boolean; oneSource?: boolean };
export type Loose = { from: string; slot: string; text: string };
// `titles` comes from cast lists; `credits` are titles where the character only shows up in a mid or end-credit scene.
export type Character = { id: string; name: string; aliases: string[]; actors: string[]; titles: string[]; credits: string[] };
export type Team = { name: string; members: string[] };
export type Graph = { nodes: Title[]; links: Link[]; loose: Loose[]; characters: Character[]; teams: Team[] };
