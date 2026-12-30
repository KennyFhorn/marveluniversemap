// Other published in-universe orders, used to double-check storyOrder. Read 2026-12-29.
// Only titles that are on our map are listed.
const list = (s) => s.trim().split(/\s+/);

// https://ordertowatch.com/marvel-cinematic-universe/ (page dated 2026-12-03)
export const orderToWatch = list(`eyes-of-wakanda captain-america captain-marvel iron-man incredible-hulk iron-man-2 thor avengers iron-man-3 dark-world
winter-soldier guardians guardians-2 age-of-ultron ant-man civil-war black-widow doctor-strange black-panther homecoming ragnarok ant-man-wasp
infinity-war endgame loki loki-2 deadpool-wolverine what-if what-if-2 what-if-3 friendly-neighborhood marvel-zombies wandavision far-from-home
falcon-winter-soldier shang-chi eternals no-way-home hawkeye echo ms-marvel moon-knight multiverse-of-madness love-and-thunder she-hulk
werewolf-by-night wakanda-forever holiday-special quantumania guardians-3 secret-invasion marvels agatha ironheart daredevil-born-again
brave-new-world thunderbolts wonder-man fantastic-four brand-new-day visionquest doomsday`);

// https://marvelmoviesinorder.com/ (page dated 2026-12-29)
export const marvelMoviesInOrder = list(`captain-america captain-marvel iron-man iron-man-2 incredible-hulk thor avengers iron-man-3 dark-world winter-soldier
guardians guardians-2 age-of-ultron ant-man civil-war black-widow black-panther homecoming doctor-strange ragnarok ant-man-wasp infinity-war endgame
loki what-if wandavision shang-chi falcon-winter-soldier far-from-home eternals no-way-home multiverse-of-madness hawkeye moon-knight wakanda-forever
echo she-hulk ms-marvel love-and-thunder werewolf-by-night holiday-special quantumania guardians-3 secret-invasion marvels agatha ironheart
deadpool-wolverine daredevil-born-again punisher-last-kill wonder-man brave-new-world thunderbolts friendly-neighborhood eyes-of-wakanda marvel-zombies
fantastic-four brand-new-day visionquest doomsday secret-wars`);
