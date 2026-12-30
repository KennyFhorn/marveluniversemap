// Writes data/graph.cypher so the same map can be loaded into a real Neo4j database.
import fs from 'node:fs';
const { nodes, links } = JSON.parse(fs.readFileSync(new URL('../data/graph.json', import.meta.url), 'utf8'));
const q = (v) => JSON.stringify(v ?? '');
const out = [
  ...nodes.map((n) => `MERGE (t:Title {id: ${q(n.id)}}) SET t.title = ${q(n.title)}, t.type = ${q(n.type)}, t.released = date(${q(n.released)}), t.imdb = ${q(n.imdb)};`),
  ...links.map((l) => `MATCH (a:Title {id: ${q(l.source)}}), (b:Title {id: ${q(l.target)}}) MERGE (a)-[r:${l.kind.toUpperCase()}]->(b)${l.text ? ` SET r.text = ${q(l.text)}` : ''};`),
];
fs.writeFileSync(new URL('../data/graph.cypher', import.meta.url), out.join('\n') + '\n');
console.log(`${out.length} statements`);
