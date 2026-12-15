// Built-in sample data for demo mode (no TMDB key). Hand-written and deliberately incomplete:
// only for trying the game out and developing it, never used once a key is set.

import type { Actor, Film } from '../engine/types';
import type { ActorPool, FilmSource } from './source';

type Entry = [title: string, year: number, alt?: string[]];

const DEMO: { actor: Actor; films: Entry[] }[] = [
  {
    actor: { id: 1, name: 'Tom Hanks', profilePath: null, tier: 'A' },
    films: [
      ['Forrest Gump', 1994], ['Toy Story', 1995], ['Saving Private Ryan', 1998], ['Cast Away', 2000],
      ['The Green Mile', 1999], ['Toy Story 2', 1999], ['Toy Story 3', 2010], ['Toy Story 4', 2019],
      ['Apollo 13', 1995], ['Big', 1988], ['Philadelphia', 1993], ['Sleepless in Seattle', 1993],
      ["You've Got Mail", 1998], ['Catch Me If You Can', 2002], ['Road to Perdition', 2002],
      ['The Da Vinci Code', 2006], ['Angels & Demons', 2009], ['Inferno', 2016], ['Captain Phillips', 2013],
      ['Bridge of Spies', 2015], ['Sully', 2016], ['The Post', 2017], ['Splash', 1984], ['The Terminal', 2004],
      ['The Polar Express', 2004], ['Cloud Atlas', 2012], ['Saving Mr. Banks', 2013], ['Elvis', 2022],
      ['A Man Called Otto', 2022], ['Turner & Hooch', 1989], ['A League of Their Own', 1992],
      ['That Thing You Do!', 1996], ['Charlie Wilson\'s War', 2007], ['Larry Crowne', 2011],
      ['A Beautiful Day in the Neighborhood', 2019], ['News of the World', 2020], ['Greyhound', 2020],
    ],
  },
  {
    actor: { id: 2, name: 'Meryl Streep', profilePath: null, tier: 'A' },
    films: [
      ['The Devil Wears Prada', 2006], ['Mamma Mia!', 2008], ['Mamma Mia! Here We Go Again', 2018],
      ['Kramer vs. Kramer', 1979], ["Sophie's Choice", 1982], ['Out of Africa', 1985],
      ['The Bridges of Madison County', 1995], ['Julie & Julia', 2009], ['The Iron Lady', 2011],
      ['Doubt', 2008], ['Into the Woods', 2014], ['The Post', 2017], ['Little Women', 2019],
      ["Don't Look Up", 2021], ['Death Becomes Her', 1992], ['The Deer Hunter', 1978], ['Adaptation.', 2002],
      ['The Hours', 2002], ['Fantastic Mr. Fox', 2009], ['It\'s Complicated', 2009],
    ],
  },
  {
    actor: { id: 3, name: 'Keanu Reeves', profilePath: null, tier: 'A' },
    films: [
      ['The Matrix', 1999], ['The Matrix Reloaded', 2003], ['The Matrix Revolutions', 2003],
      ['The Matrix Resurrections', 2021], ['John Wick', 2014], ['John Wick: Chapter 2', 2017],
      ['John Wick: Chapter 3 – Parabellum', 2019], ['John Wick: Chapter 4', 2023], ['Speed', 1994],
      ['Point Break', 1991], ["Bill & Ted's Excellent Adventure", 1989], ["Bill & Ted's Bogus Journey", 1991],
      ['Constantine', 2005], ["The Devil's Advocate", 1997], ['The Lake House', 2006], ['Toy Story 4', 2019],
      ['Bram Stoker\'s Dracula', 1992], ['Something\'s Gotta Give', 2003],
    ],
  },
  {
    actor: { id: 4, name: 'Julia Roberts', profilePath: null, tier: 'A' },
    films: [
      ['Pretty Woman', 1990], ['Notting Hill', 1999], ['Erin Brockovich', 2000], ["Ocean's Eleven", 2001],
      ["Ocean's Twelve", 2004], ["My Best Friend's Wedding", 1997], ['Runaway Bride', 1999],
      ['Steel Magnolias', 1989], ['Hook', 1991], ['Eat Pray Love', 2010], ['Wonder', 2017],
      ['Mona Lisa Smile', 2003], ['Closer', 2004], ['Ticket to Paradise', 2022], ['Flatliners', 1990],
    ],
  },
  {
    actor: { id: 5, name: 'Denzel Washington', profilePath: null, tier: 'A' },
    films: [
      ['Training Day', 2001], ['Malcolm X', 1992], ['Glory', 1989], ['Philadelphia', 1993],
      ['Remember the Titans', 2000], ['American Gangster', 2007], ['The Equalizer', 2014],
      ['The Equalizer 2', 2018], ['The Equalizer 3', 2023], ['Man on Fire', 2004], ['Inside Man', 2006],
      ['Flight', 2012], ['Fences', 2016], ['The Book of Eli', 2010], ['Gladiator II', 2024],
      ['Unstoppable', 2010], ['Safe House', 2012],
    ],
  },
  {
    actor: { id: 6, name: 'Sandra Bullock', profilePath: null, tier: 'A' },
    films: [
      ['Speed', 1994], ['Gravity', 2013], ['The Blind Side', 2009], ['Miss Congeniality', 2000],
      ['The Proposal', 2009], ['While You Were Sleeping', 1995], ['Bird Box', 2018], ["Ocean's 8", 2018],
      ['The Lake House', 2006], ['Demolition Man', 1993], ['The Heat', 2013], ['Crash', 2004],
      ['Minions', 2015], ['The Lost City', 2022], ['Practical Magic', 1998],
    ],
  },
  {
    actor: { id: 7, name: 'Kevin Bacon', profilePath: null, tier: 'B' },
    films: [
      ['Footloose', 1984], ['Apollo 13', 1995], ['A Few Good Men', 1992], ['Tremors', 1990],
      ['Mystic River', 2003], ['X-Men: First Class', 2011], ['Flatliners', 1990], ['JFK', 1991],
      ['The River Wild', 1994], ['Crazy, Stupid, Love.', 2011], ['Friday the 13th', 1980],
    ],
  },
  {
    actor: { id: 8, name: 'Emma Thompson', profilePath: null, tier: 'B' },
    films: [
      ['Love Actually', 2003], ['Sense and Sensibility', 1995], ['Nanny McPhee', 2005],
      ['Harry Potter and the Prisoner of Azkaban', 2004], ['Saving Mr. Banks', 2013],
      ['The Remains of the Day', 1993], ['Howards End', 1992], ['Cruella', 2021], ['Matilda the Musical', 2022],
      ['Men in Black 3', 2012], ['Stranger than Fiction', 2006], ['Brave', 2012],
    ],
  },
  {
    actor: { id: 9, name: 'Harrison Ford', profilePath: null, tier: 'A' },
    films: [
      ['Star Wars', 1977, ['Star Wars: Episode IV - A New Hope', 'A New Hope']],
      ['The Empire Strikes Back', 1980, ['Star Wars: Episode V - The Empire Strikes Back']],
      ['Return of the Jedi', 1983, ['Star Wars: Episode VI - Return of the Jedi']],
      ['Star Wars: The Force Awakens', 2015], ['Raiders of the Lost Ark', 1981],
      ['Indiana Jones and the Temple of Doom', 1984], ['Indiana Jones and the Last Crusade', 1989],
      ['Indiana Jones and the Kingdom of the Crystal Skull', 2008], ['Indiana Jones and the Dial of Destiny', 2023],
      ['Blade Runner', 1982], ['Blade Runner 2049', 2017], ['The Fugitive', 1993], ['Air Force One', 1997],
      ['Witness', 1985], ['Patriot Games', 1992], ['Clear and Present Danger', 1994], ['What Lies Beneath', 2000],
    ],
  },
];

function toFilms(actorId: number, entries: Entry[]): Film[] {
  return entries.map(([title, year, alt], i) => ({
    id: actorId * 1000 + i,
    title,
    year: String(year),
    posterPath: null,
    popularity: entries.length - i, // listed roughly most-famous first
    altTitles: alt ?? [],
  }));
}

export class DemoSource implements FilmSource {
  readonly demo = true;

  async loadPool(): Promise<ActorPool> {
    return { generatedAt: 'demo', actors: DEMO.map((d) => d.actor) };
  }

  async searchActors(query: string): Promise<Actor[]> {
    const q = query.trim().toLowerCase();
    return DEMO.map((d) => d.actor).filter((a) => q && a.name.toLowerCase().includes(q));
  }

  async loadFilms(actor: Actor, onProgress?: (done: number, total: number) => void): Promise<Film[]> {
    const entry = DEMO.find((d) => d.actor.id === actor.id);
    const films = entry ? toFilms(actor.id, entry.films) : [];
    onProgress?.(films.length, films.length);
    await new Promise((r) => setTimeout(r, 300));
    return films;
  }
}
