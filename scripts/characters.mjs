// Builds the character index from each article's cast section, plus the hand-added end-credit appearances.
import { cameos, teams, aliases, notCharacters, extraAppearances } from '../data/cameos.mjs';

export const norm = (s) => s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');

const strip = (s) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '')
  .replace(/\{\{(?:nowrap|nobr)\|([^{}]*)\}\}/gi, '$1').replace(/\{\{\s*cast ?list(?:ing)?\s*\|/gi, '')
  .replace(/\{\{[^{}]*\}\}/g, '').replace(/'{2,}/g, '').replace(/\bDr\.\s+/g, '');

function castSection(text) {
  const heads = [...text.matchAll(/^(==+)\s*(.*?)\s*\1\s*$/gm)];
  const start = heads.find((h) => /^(voice )?cast|characters/i.test(h[2]));
  if (!start) return '';
  const next = heads.find((h) => h.index > start.index && h[1].length <= start[1].length);
  return text.slice(start.index, next?.index);
}

const LINK = String.raw`\[\[(?:[^\[\]|]*\|)?([^\[\]]*)\]\]`;
// "[[Actor]] as [[Character]]" in bullets and prose, and "* Actor as Character" bullets without links.
const PATTERNS = [
  new RegExp(`${LINK}(?:,)? (?:as|voices) (?:the )?${LINK}`, 'g'),
  new RegExp(`${LINK} as ((?:[A-Z][\\w.'"-]*)(?: (?:[A-Z"][\\w.'"-]*|/|the|of|von|van|de))*)`, 'g'),
  new RegExp(String.raw`^\*+\s*(?:${LINK}|([A-Z][\w.' -]+?)) as (?:${LINK}|([^:<\n\[]+))`, 'gm'),
];

function parseCast(text) {
  const section = strip(castSection(text));
  const found = [];
  for (const [i, pattern] of PATTERNS.entries())
    for (const m of section.matchAll(pattern))
      found.push(i < 2 ? { actor: m[1], name: m[2] } : { actor: m[1] ?? m[2], name: m[3] ?? m[4] });
  return found;
}

// Cameos written as "... appears as [[Name (Marvel Cinematic Universe)|Name]]" rather than "Actor as Name".
const CAMEO = /(?:cameo|appears|reprises|reprising|returns)[^.\[\]]{0,80}? as \[\[[^\]|]*\(Marvel Cinematic Universe\)\|([^\]]*)\]\]/g;

const aliasOf = new Map(Object.entries(aliases).map(([from, to]) => [norm(from), to]));
const skip = new Set(notCharacters.map(norm));

export function buildCharacters(texts) {
  const byKey = new Map();
  const add = (raw, titleId, actor, fromCredits) => {
    const parts = raw.split('/').map((p) => p.replace(/\s+/g, ' ').split(/(?<=\w{3})\. (?=[A-Z])/)[0].replace(/[,.;:]+$/, '').replace(/'s$/, '').trim()).filter(Boolean);
    if (!parts.length || parts[0].length > 45 || !/^[A-Z0-9]/.test(parts[0])) return;
    if (/^(Himself|Herself|Themselves|A|An|The)$/i.test(parts[0])) return;
    const plain = parts[0].replace(/ "[^"]*"/, '');
    const name = aliasOf.get(norm(plain)) ?? plain;
    const key = norm(name);
    if (skip.has(key)) return;
    let c = byKey.get(key);
    if (!c) byKey.set(key, (c = { id: key, name, aliases: new Set(), actors: new Set(), titles: new Set(), credits: new Set() }));
    for (const p of [...parts, plain]) if (norm(p) !== key) c.aliases.add(p);
    if (actor) c.actors.add(actor.trim());
    (fromCredits ? c.credits : c.titles).add(titleId);
  };
  for (const [titleId, text] of texts) for (const { actor, name } of parseCast(text)) add(name, titleId, actor, false);
  for (const [titleId, text] of texts) for (const m of strip(castSection(text)).matchAll(CAMEO)) add(m[1], titleId, null, false);
  for (const [titleId, names] of Object.entries(extraAppearances)) for (const name of names) add(name, titleId, null, false);
  for (const { title, names } of cameos) for (const name of names) add(name, title, null, true);

  const characters = [...byKey.values()].map((c) => ({
    id: c.id, name: c.name, aliases: [...c.aliases], actors: [...c.actors],
    titles: [...c.titles], credits: [...c.credits].filter((t) => !c.titles.has(t)),
  })).sort((a, b) => a.name.localeCompare(b.name));

  const teamList = Object.entries(teams).map(([name, members]) => {
    const ids = members.map(norm).filter((id) => byKey.has(id));
    const missing = members.filter((m) => !byKey.has(norm(m)));
    if (missing.length) console.log(`team ${name}: not found: ${missing.join(', ')}`);
    return { name, members: ids };
  });
  return { characters, teams: teamList };
}
