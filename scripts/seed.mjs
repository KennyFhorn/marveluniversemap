// Creates the tables and reloads them from data/graph.json in one transaction.
import fs from 'node:fs';
import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set (run: vercel env pull .env.local)');
const sql = neon(process.env.DATABASE_URL);
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const { nodes, links, loose, characters, teams } = JSON.parse(read('../data/graph.json'));

for (const statement of read('../db/schema.sql').split(';').map((s) => s.trim()).filter(Boolean)) await sql.query(statement);

await sql.transaction([
  sql`delete from loose_threads`,
  sql`delete from links`,
  sql`delete from titles`,
  sql`delete from characters`,
  sql`delete from teams`,
  ...characters.map((c) => sql`insert into characters (id, name, data) values (${c.id}, ${c.name}, ${JSON.stringify(c)})`),
  ...teams.map((t) => sql`insert into teams (name, data) values (${t.name}, ${JSON.stringify(t)})`),
  ...nodes.map((n) => sql`insert into titles (id, release_order, story_order, imdb_id, data) values (${n.id}, ${n.releaseOrder}, ${n.storyOrder}, ${n.imdb}, ${JSON.stringify(n)})`),
  ...links.map((l) => sql`insert into links (source, target, kind, data) values (${l.source}, ${l.target}, ${l.kind}, ${JSON.stringify(l)})`),
  ...loose.map((l) => sql`insert into loose_threads (source, data) values (${l.from}, ${JSON.stringify(l)})`),
]);
console.log(`Seeded ${nodes.length} titles, ${links.length} links, ${loose.length} loose threads, ${characters.length} characters`);
