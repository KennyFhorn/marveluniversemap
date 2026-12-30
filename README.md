# Marvel Universe Map

An unofficial fan project: every MCU film and Disney+ series (plus the other studios' films that feed the multiverse) as a 2D/3D web.

| String | Meaning |
| --- | --- |
| Blue | US release order |
| Gold | In-universe story order |
| Red | End-credit teases (mid-credits and after the full scroll) |
| Violet (off by default) | Multiverse crossovers |

Click a title to gather its connections into clear space; click empty space or press Esc to release. Dragging a title pulls its connections along. The in-app "How to explore" box lists all controls.

Card numbers are release order (1 is X-Men, 2000), or story order when "Story" is selected. In 3D, zooming in pulls the cards closer together. "Table" lists every title in sortable columns. The site installs to a phone home screen as "Marvel Map" (icons: `npm run icons`).

On phones and tablets the flat map is the default (one finger slides, two fingers zoom), a tapped title keeps its focus until empty space or "Reset" is tapped, and 3D controls are slower.

Spoiler text stays hidden until you reveal it.

Search by title, character, actor, team or year, or pick from the character drop-down; matching titles light up.
Characters come from each article's cast section; end-credit appearances, teams and spelling merges are in `data/cameos.mjs`.

## Stack
Next.js, Tailwind CSS, react-force-graph (three.js), Neon Postgres. Without `DATABASE_URL` the app uses `data/graph.json`.

## Run
    npm install
    npm run dev

## Change the data
1. Edit `data/titles.mjs`.
2. `npm run data` rebuilds `data/graph.json`.
3. `vercel env pull .env.local` then `npm run seed` reloads Neon.

`node scripts/export-cypher.mjs` writes `data/graph.cypher` for loading into Neo4j.

## Sources
- Titles, IMDb IDs, thumbnails and most end-credit descriptions: Wikipedia and Wikidata
- Story order: Disney+ timeline as reported by [The Direct](https://thedirect.com/article/disney-plus-mcu-timeline-visionquest-season-1). Entries it omits are marked "estimated".

Not affiliated with Marvel or Disney. Marvel names, logos and artwork belong to their owners.
