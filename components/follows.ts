// Stories that carry straight on: sequels, later seasons, spin-offs and continuations,
// as each title's Wikipedia introduction describes them. Kept in code, not the database.
const CHAINS: string[][] = [
  ['x-men', 'x2', 'x-men-3'],
  ['spider-man', 'spider-man-2', 'spider-man-3'],
  ['amazing-spider-man', 'amazing-spider-man-2'],
  ['deadpool', 'deadpool-2', 'deadpool-wolverine'],
  ['iron-man', 'iron-man-2', 'iron-man-3'],
  ['thor', 'dark-world', 'ragnarok', 'love-and-thunder'],
  ['captain-america', 'winter-soldier', 'civil-war'],
  ['falcon-winter-soldier', 'brave-new-world'],
  ['avengers', 'age-of-ultron', 'infinity-war', 'endgame', 'doomsday', 'secret-wars'],
  ['guardians', 'guardians-2', 'holiday-special', 'guardians-3'],
  ['ant-man', 'ant-man-wasp', 'quantumania'],
  ['black-panther', 'wakanda-forever', 'ironheart'],
  ['captain-marvel', 'marvels'],
  ['ms-marvel', 'marvels'],
  ['wandavision', 'agatha'],
  ['wandavision', 'visionquest'],
  ['wandavision', 'multiverse-of-madness'],
  ['doctor-strange', 'multiverse-of-madness'],
  ['hawkeye', 'echo'],
  ['loki', 'loki-2'],
  ['what-if', 'what-if-2', 'what-if-3'],
  ['what-if', 'marvel-zombies'],
  ['homecoming', 'far-from-home', 'no-way-home', 'brand-new-day'],
  ['daredevil-born-again', 'daredevil-born-again-2'],
];

export const FOLLOWS = CHAINS.flatMap((chain) =>
  chain.slice(1).map((target, i) => ({ source: chain[i], target, kind: 'follows' as const })));
