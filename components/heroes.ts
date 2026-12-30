// Whose story each title is. Clicking one also brings forward every title that character appears in.
const HEADLINERS: Record<string, string[]> = {
  'Tony Stark': ['iron-man', 'iron-man-2', 'iron-man-3'],
  'Bruce Banner': ['hulk', 'incredible-hulk'],
  'Jennifer Walters': ['she-hulk'],
  'Steve Rogers': ['captain-america', 'winter-soldier', 'civil-war'],
  'Sam Wilson': ['falcon-winter-soldier', 'brave-new-world'],
  Thor: ['thor', 'dark-world', 'ragnarok', 'love-and-thunder'],
  Loki: ['loki', 'loki-2'],
  'Peter Parker': ['spider-man', 'spider-man-2', 'spider-man-3', 'amazing-spider-man', 'amazing-spider-man-2', 'homecoming',
    'far-from-home', 'no-way-home', 'friendly-neighborhood', 'brand-new-day'],
  'Natasha Romanoff': ['black-widow'],
  'Clint Barton': ['hawkeye'],
  "T'Challa": ['black-panther'],
  'Stephen Strange': ['doctor-strange', 'multiverse-of-madness'],
  'Scott Lang': ['ant-man', 'ant-man-wasp', 'quantumania'],
  'Carol Danvers': ['captain-marvel', 'marvels'],
  'Peter Quill': ['guardians', 'guardians-2', 'guardians-3', 'holiday-special'],
  'Wanda Maximoff': ['wandavision'],
  'Agatha Harkness': ['agatha'],
  Vision: ['visionquest'],
  'Kamala Khan': ['ms-marvel'],
  'Maya Lopez': ['echo'],
  'Matt Murdock': ['daredevil-born-again', 'daredevil-born-again-2'],
  Deadpool: ['deadpool', 'deadpool-2', 'deadpool-wolverine'],
  Logan: ['logan', 'deadpool-wolverine'],
};

export const headliners = (titleId: string) =>
  Object.entries(HEADLINERS).filter(([, titles]) => titles.includes(titleId)).map(([name]) => name);
