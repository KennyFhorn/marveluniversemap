import { neon } from '@neondatabase/serverless';
import fallback from '@/data/graph.json';
import type { Graph } from './types';

// Neon is the source when configured; the bundled JSON keeps the map up if it is not.
export async function getGraph(): Promise<Graph> {
  const url = process.env.DATABASE_URL;
  if (!url) return fallback as Graph;
  try {
    const sql = neon(url);
    const [nodes, links, loose, characters, teams] = await Promise.all([
      sql`select data from titles order by release_order`,
      sql`select data from links order by id`,
      sql`select data from loose_threads order by id`,
      sql`select data from characters order by name`,
      sql`select data from teams order by name`,
    ]);
    if (!nodes.length) return fallback as Graph;
    return { nodes: nodes.map((r) => r.data), links: links.map((r) => r.data), loose: loose.map((r) => r.data),
      characters: characters.map((r) => r.data), teams: teams.map((r) => r.data) } as Graph;
  } catch (error) {
    console.error('Neon read failed, using bundled data', error);
    return fallback as Graph;
  }
}
