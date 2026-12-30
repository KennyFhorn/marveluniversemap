// Who appears in each mid-credits or end-credits scene. title id | characters (use the cast-list names).
// Added by hand: cast lists do not reliably include these.
export const cameos = `
iron-man|Nick Fury, Tony Stark
iron-man-2|Phil Coulson
thor|Nick Fury, Erik Selvig, Loki
captain-america|Nick Fury, Steve Rogers
avengers|Thanos, Tony Stark, Steve Rogers, Thor, Bruce Banner, Natasha Romanoff, Clint Barton
iron-man-3|Tony Stark, Bruce Banner
dark-world|Sif, Volstagg, Taneleer Tivan, Thor, Jane Foster
winter-soldier|Wolfgang von Strucker, Pietro Maximoff, Wanda Maximoff, Bucky Barnes
guardians|Groot, Drax, Taneleer Tivan, Howard the Duck
age-of-ultron|Thanos
ant-man|Hank Pym, Hope van Dyne, Steve Rogers, Sam Wilson, Bucky Barnes
civil-war|Bucky Barnes, Steve Rogers, T'Challa, Peter Parker
doctor-strange|Stephen Strange, Thor, Karl Mordo, Jonathan Pangborn
guardians-2|Kraglin, Drax, Stakar Ogord, Ayesha, Groot, Peter Quill
homecoming|Adrian Toomes, Mac Gargan, Steve Rogers
ragnarok|Thor, Loki, Grandmaster
black-panther|T'Challa, Shuri, Bucky Barnes
infinity-war|Nick Fury, Maria Hill
ant-man-wasp|Scott Lang, Hank Pym, Hope van Dyne, Janet van Dyne
captain-marvel|Carol Danvers, Steve Rogers, Natasha Romanoff, Bruce Banner, James Rhodes, Nick Fury, Goose
endgame|Doctor Doom, Bruce Banner
far-from-home|Peter Parker, J. Jonah Jameson, Nick Fury, Maria Hill, Talos, Soren
wandavision|Monica Rambeau, Wanda Maximoff
falcon-winter-soldier|John Walker, Sharon Carter
loki|Loki
what-if|Peggy Carter, Natasha Romanoff
black-widow|Yelena Belova, Valentina Allegra de Fontaine
shang-chi|Shang-Chi, Katy, Wong, Bruce Banner, Carol Danvers, Xialing
eternals|Thena, Makkari, Druig, Eros, Pip the Troll, Dane Whitman, Blade
no-way-home|Eddie Brock, Stephen Strange
moon-knight|Jake Lockley, Arthur Harrow
multiverse-of-madness|Stephen Strange, Clea
ms-marvel|Kamala Khan, Carol Danvers
love-and-thunder|Zeus, Hercules, Jane Foster, Heimdall
she-hulk|Wong, Emil Blonsky
wakanda-forever|Shuri, Nakia, Toussaint
quantumania|Kang, Loki, Mobius, Victor Timely
guardians-3|Rocket, Peter Quill
marvels|Monica Rambeau, Hank McCoy
loki-2|Sylvie
echo|Wilson Fisk
deadpool-wolverine|Deadpool, Johnny Storm, Cassandra Nova
brave-new-world|Sam Wilson, Samuel Sterns
thunderbolts|Yelena Belova, Bucky Barnes, Alexei Shostakov, John Walker, Ava Starr, Bob
ironheart|Parker Robbins, Zelma Stanton
daredevil-born-again|Frank Castle
fantastic-four|Sue Storm, Franklin Richards, Doctor Doom
visionquest|Ultron, Doctor Doom, Wanda Maximoff
deadpool|Deadpool
x-men-3|Charles Xavier, Moira MacTaggert
deadpool-2|Deadpool
`.trim().split('\n').map((line) => {
  const [title, names] = line.split('|');
  return { title, names: names.split(',').map((n) => n.trim()) };
});

// Teams you can search or pick. A team lights up every title any member appears in.
export const teams = {
  Avengers: ['Tony Stark', 'Steve Rogers', 'Thor', 'Bruce Banner', 'Natasha Romanoff', 'Clint Barton'],
  Eternals: ['Sersi', 'Ikaris', 'Thena', 'Ajak', 'Kingo', 'Sprite', 'Phastos', 'Makkari', 'Druig', 'Gilgamesh'],
  'Guardians of the Galaxy': ['Peter Quill', 'Gamora', 'Drax', 'Rocket', 'Groot', 'Mantis', 'Nebula'],
  'Fantastic Four': ['Reed Richards', 'Sue Storm', 'Johnny Storm', 'Ben Grimm'],
  Thunderbolts: ['Yelena Belova', 'Bucky Barnes', 'John Walker', 'Ava Starr', 'Alexei Shostakov', 'Bob'],
  'X-Men': ['Charles Xavier', 'Logan', 'Jean Grey', 'Scott Summers', 'Ororo Munroe', 'Rogue', 'Hank McCoy'],
};

// Different spellings that are the same character: variant -> name to file it under.
export const aliases = {
  'James Howlett': 'Logan', Wolverine: 'Logan', 'Wade Wilson': 'Deadpool', 'Doctor Strange Supreme': 'Stephen Strange',
  'Doctor Strange': 'Stephen Strange', 'Captain Carter': 'Peggy Carter', 'Margaret Carter': 'Peggy Carter', 'Star-Lord': 'Peter Quill',
  'Victor von Doom': 'Doctor Doom', 'Raven Darkholme': 'Mystique', 'Eric Lensherr': 'Magneto', 'Erik Lensherr': 'Magneto',
  'Erik Lehnsherr': 'Magneto', 'Susan Storm': 'Sue Storm', 'Kang the Conqueror': 'Kang', 'Mobius M. Mobius': 'Mobius',
  'Drax the Destroyer': 'Drax', 'James Buchanan Barnes': 'Bucky Barnes', 'Professor X': 'Charles Xavier', Xavier: 'Charles Xavier',
  'Professor Charles Xavier': 'Charles Xavier', 'Henry McCoy': 'Hank McCoy', Beast: 'Hank McCoy',
  'Kraglin Obfonteri': 'Kraglin', Cyclops: 'Scott Summers', Storm: 'Ororo Munroe', Nightcrawler: 'Kurt Wagner', 'Eric Brooks': 'Blade',
  Daredevil: 'Matt Murdock', Hulk: 'Bruce Banner', 'Virginia Potts': 'Pepper Potts', 'Eugene Thompson': 'Flash Thompson',
  Flash: 'Flash Thompson', 'Robert Reynolds': 'Bob', 'Bob Reynolds': 'Bob', Cassie: 'Cassie Lang', 'Katy Chen': 'Katy',
  'Xu Shang-Chi': 'Shang-Chi', 'Xu Xialing': 'Xialing', 'Edward Brock Jr': 'Eddie Brock', "N'Jadaka": 'Killmonger',
  Ned: 'Ned Leeds', Michelle: 'Michelle Jones-Watson', MJ: 'Michelle Jones-Watson',
};

// Words the parser can pick up that are not characters.
export const notCharacters = ['The New York Times', 'U', 'U.S', 'DODC', 'Department of Damage Control', 'Japanese prime minister',
  'Chinatown', 'Selim', 'Parker', 'Professor', 'Stark', 'Dr', 'Aamir Khan'];

// Appearances the cast lists phrase in a way the parser misses. title id | characters
export const extraAppearances = {
  // What If...? lists its cast only inside the episode summaries.
  'what-if': ['Tony Stark', 'Steve Rogers', 'Bruce Banner', 'Thor', 'Loki', 'Peter Parker', 'Natasha Romanoff', 'Clint Barton', 'Scott Lang', 'Carol Danvers', 'Wanda Maximoff', 'Stephen Strange', "T'Challa"],
  'what-if-2': ['Tony Stark', 'Steve Rogers', 'Bruce Banner', 'Thor', 'Loki', 'Natasha Romanoff', 'Clint Barton', 'Scott Lang', 'Wanda Maximoff', 'Stephen Strange'],
  'what-if-3': ['Bruce Banner', 'Thor', 'Loki', 'Natasha Romanoff', 'Sam Wilson', 'Carol Danvers', 'Stephen Strange'],
  'deadpool-wolverine': ['Blade'], 'incredible-hulk': ['Tony Stark'], 'multiverse-of-madness': ['Charles Xavier'] };
