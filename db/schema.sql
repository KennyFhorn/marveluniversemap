create table if not exists titles (
  id text primary key,
  release_order int not null,
  story_order int,
  imdb_id text,
  data jsonb not null
);
create table if not exists links (
  id serial primary key,
  source text not null references titles(id),
  target text not null references titles(id),
  kind text not null check (kind in ('release', 'story', 'credits', 'crossover')),
  data jsonb not null
);
create table if not exists loose_threads (
  id serial primary key,
  source text not null references titles(id),
  data jsonb not null
);
create table if not exists characters (
  id text primary key,
  name text not null,
  data jsonb not null
);
create table if not exists teams (
  name text primary key,
  data jsonb not null
);
