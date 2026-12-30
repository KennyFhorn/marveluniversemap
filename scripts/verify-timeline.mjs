// Compares our story order with other sources and writes docs/VERIFICATION.md.
import fs from 'node:fs';
import { titles, storyOrder } from '../data/titles.mjs';
import { orderToWatch, marvelMoviesInOrder } from '../data/timeline-sources.mjs';

const name = (id) => titles.find((t) => t.id === id).title;
const ours = storyOrder.map((s) => s.replace('*', ''));
const sources = { OrderToWatch: orderToWatch, 'Marvel Movies in Order': marvelMoviesInOrder };

// Position of each title among only the titles both lists contain, so missing entries do not shift numbers.
const ranks = (other) => {
  const shared = new Set(ours.filter((id) => other.includes(id)));
  const rank = (list) => new Map(list.filter((id) => shared.has(id)).map((id, i) => [id, i + 1]));
  return { mine: rank(ours), theirs: rank(other), size: shared.size };
};

let out = `# Story order double-check

Our order follows the Disney+ timeline as reported by The Direct. It is compared below with two fan-maintained lists.
Regenerate with \`node scripts/verify-timeline.mjs\`.
`;
for (const [label, list] of Object.entries(sources)) {
  const { mine, theirs, size } = ranks(list);
  const moved = [...mine.keys()].filter((id) => Math.abs(mine.get(id) - theirs.get(id)) >= 3);
  out += `\n## ${label}\n\n${size} titles in common; ${size - moved.length} sit within two places of ours. The rest:\n\n`;
  out += '| Title | Our position | Their position |\n| --- | --- | --- |\n';
  out += moved.map((id) => `| ${name(id)} | ${mine.get(id)} | ${theirs.get(id)} |`).join('\n') + '\n';
  console.log(label, `${size - moved.length}/${size} agree;`, moved.join(' '));
}
out += `
## End-credit teases
Checked against [The Sacred Timeline](https://thesacredtimeline.com/marvel-post-credit-scenes), [Marvelpedia](https://themarvelpedia.com/post-credits) and Wikipedia.

- Changed: *Daredevil: Born Again* Season 1's escape scene now points to *The Punisher: One Last Kill*.
- Added: *Deadpool* to *Deadpool 2*, the *Endgame: Encore* Doom scene, and loose threads for *X-Men: The Last Stand* and *No Way Home*.
- Removed: a crossover from *X-Men* (2000) to *The Marvels*; Kelsey Grammer first played Beast in *The Last Stand*.
- Only one source describes the *Encore* scene, so it is labeled "one source".
- Not checked against a second source: end credits of the other studios' films, and the multiverse crossovers.
- Not mapped: joke and character-only scenes (shawarma, Howard the Duck and the like) and most mid-season series scenes.
`;
fs.mkdirSync(new URL('../docs/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../docs/VERIFICATION.md', import.meta.url), out);
