// Builds data/graph.json from data/titles.mjs, adding IMDb IDs (Wikidata) and poster thumbnails (Wikipedia).
import fs from 'node:fs';
import { titles, storyOrder, credits, crossovers, posterFiles, posterSwaps } from '../data/titles.mjs';
import { buildCharacters } from './characters.mjs';

const UA = { headers: { 'User-Agent': 'marveluniversemap-fan-project/0.1' } };
const get = async (url) => {
  const res = await fetch(url, UA);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
};

const pages = new Map();
for (let i = 0; i < titles.length; i += 40) {
  const batch = titles.slice(i, i + 40).map((t) => t.wiki);
  const d = await get('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1' +
    '&prop=pageprops|pageimages&piprop=thumbnail&pithumbsize=250&pilicense=any&pilimit=50&titles=' + encodeURIComponent(batch.join('|')));
  const resolved = new Map(batch.map((t) => [t, t]));
  for (const r of [...(d.query.normalized ?? []), ...(d.query.redirects ?? [])])
    for (const [k, v] of resolved) if (v === r.from) resolved.set(k, r.to);
  for (const [k, v] of resolved) pages.set(k, d.query.pages.find((p) => p.title === v));
}

// Article text is fetched separately: the API caps how much content one request returns.
const text = new Map();
for (let i = 0; i < titles.length; i += 20) {
  const batch = titles.slice(i, i + 20).map((t) => t.wiki);
  const d = await get('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent(batch.join('|')));
  for (const want of batch) {
    let title = want;
    for (const r of [...(d.query.normalized ?? []), ...(d.query.redirects ?? [])]) if (title === r.from) title = r.to;
    const content = d.query.pages.find((p) => p.title === title)?.revisions?.[0]?.slots.main.content;
    if (content) text.set(want, content);
    else console.log('no article text:', want);
  }
}

const qids = [...new Set([...pages.values()].map((p) => p?.pageprops?.wikibase_item).filter(Boolean))];
const imdbByQid = new Map();
for (let i = 0; i < qids.length; i += 45) {
  const d = await get('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=' + qids.slice(i, i + 45).join('|'));
  for (const [q, e] of Object.entries(d.entities)) imdbByQid.set(q, e.claims?.P345?.[0]?.mainsnak.datavalue?.value);
}

const posterOverrides = new Map();
for (const [id, file] of Object.entries(posterFiles)) {
  const d = await get('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=url&iiurlwidth=250&titles=' + encodeURIComponent('File:' + file));
  const info = d.query.pages[0].imageinfo?.[0];
  if (info) posterOverrides.set(id, info.thumburl ?? info.url);
}

const byDate = [...titles].sort((a, b) => a.released.localeCompare(b.released));
const story = storyOrder.map((s) => ({ id: s.replace('*', ''), estimated: s.endsWith('*') }));
const ids = new Set(titles.map((t) => t.id));
for (const id of [...story.map((s) => s.id), ...[...credits, ...crossovers].flatMap((l) => [l.from, l.to])])
  if (id && !ids.has(id)) throw new Error(`Unknown title id: ${id}`);

const nodes = byDate.map((t, i) => {
  const page = pages.get(t.wiki);
  const at = story.findIndex((s) => s.id === t.id);
  return {
    id: t.id, title: t.title, type: t.type, universe: t.universe, released: t.released,
    releaseOrder: i + 1,
    storyOrder: at < 0 ? null : at + 1,
    storyEstimated: at >= 0 && story[at].estimated,
    imdb: t.imdb || imdbByQid.get(page?.pageprops?.wikibase_item) || null,
    wiki: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(t.wiki.replaceAll(' ', '_')),
    poster: posterSwaps[t.id]?.url ?? page?.thumbnail?.source ?? posterOverrides.get(t.id) ?? null,
    posterKeep: posterSwaps[t.id]?.keep,
  };
});

const links = [];
byDate.slice(1).forEach((t, i) => links.push({ source: byDate[i].id, target: t.id, kind: 'release' }));
story.slice(1).forEach((s, i) => links.push({ source: story[i].id, target: s.id, kind: 'story' }));
for (const c of credits) if (c.to) links.push({ source: c.from, target: c.to, kind: 'credits', slot: c.slot, text: c.text, theory: c.theory, oneSource: c.oneSource });
for (const c of crossovers) links.push({ source: c.from, target: c.to, kind: 'crossover', text: c.text });
const loose = credits.filter((c) => !c.to).map(({ from, slot, text }) => ({ from, slot, text }));

const { characters, teams } = buildCharacters(byDate.filter((t) => text.has(t.wiki)).map((t) => [t.id, text.get(t.wiki)]));
console.log(`${characters.length} characters, ${characters.filter((c) => c.titles.length + c.credits.length > 1).length} in two or more titles`);
const noCast = byDate.filter((t) => !characters.some((c) => c.titles.includes(t.id))).map((t) => t.id);
console.log('no cast found:', noCast.join(' ') || 'none');

fs.writeFileSync(new URL('../data/graph.json', import.meta.url), JSON.stringify({ nodes, links, loose, characters, teams }, null, 1));
console.log(`${nodes.length} titles, ${links.length} links, ${loose.length} loose threads`);
console.log('no IMDb id:', nodes.filter((n) => !n.imdb).map((n) => n.id).join(' ') || 'none');
console.log('no poster:', nodes.filter((n) => !n.poster).map((n) => n.id).join(' ') || 'none');
