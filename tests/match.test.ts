import { describe, expect, it } from 'vitest';
import { allowedEdits, createMatcher, editDistance } from '../src/engine/match';
import { normalize } from '../src/engine/normalize';
import type { Film } from '../src/engine/types';

let nextId = 1;
const film = (title: string, popularity = 10, altTitles: string[] = []): Film => ({
  id: nextId++, title, year: '', posterPath: null, popularity, altTitles,
});

const films = [
  film('Toy Story', 90),
  film('Toy Story 2', 70),
  film('Toy Story 3', 80),
  film('Toy Story 4', 60),
  film('Forrest Gump', 100),
  film("Schindler's List", 50),
  film('Saving Private Ryan', 85),
  film('The Da Vinci Code', 40),
  film('Angels & Demons', 30),
  film('Mission: Impossible – Fallout', 50),
  film('Harry Potter and the Philosopher\'s Stone', 95, ["Harry Potter and the Sorcerer's Stone"]),
  film('Big', 45),
  film('Splash', 35),
  film('Apollo 13', 65),
  film('Cast Away', 75),
  film('Spider-Man: No Way Home', 99),
  film('Rocky V', 20),
  film("Ocean's Eleven", 55),
  film("Ocean's Twelve", 45),
  film('Amélie', 30, ['Le Fabuleux Destin d\'Amélie Poulain']),
  film('Star Wars: Episode IV - A New Hope', 88, ['Star Wars']),
  film('Star Wars: Episode V - The Empire Strikes Back', 87, ['The Empire Strikes Back']),
];
const m = createMatcher(films);
const title = (guess: string, named?: Set<number>) => m.match(guess, named)?.title ?? null;

describe('normalize', () => {
  it('tidies case, accents, punctuation, articles and numbers', () => {
    expect(normalize('The Da Vinci Code')).toBe('da vinci code');
    expect(normalize("Schindler's List")).toBe('schindlers list');
    expect(normalize('Angels & Demons')).toBe('angels and demons');
    expect(normalize('Amélie')).toBe('amelie');
    expect(normalize('Rocky V')).toBe('rocky 5');
    expect(normalize("Ocean's Eleven")).toBe('oceans 11');
    expect(normalize('  A   Bug’s Life ')).toBe('bugs life');
  });
});

describe('editDistance', () => {
  it('counts swaps as one edit', () => {
    expect(editDistance('forrest', 'forrset')).toBe(1);
    expect(editDistance('abc', 'abc')).toBe(0);
    expect(editDistance('kitten', 'sitting')).toBe(3);
  });
  it('allows 1 edit per 5 characters, none for 4 or fewer', () => {
    expect(allowedEdits(3)).toBe(0);
    expect(allowedEdits(4)).toBe(0);
    expect(allowedEdits(5)).toBe(1);
    expect(allowedEdits(11)).toBe(2);
  });
});

describe('matching', () => {
  it('accepts exact and tidied titles', () => {
    expect(title('forrest gump')).toBe('Forrest Gump');
    expect(title('Da Vinci Code')).toBe('The Da Vinci Code');
    expect(title('the da vinci code')).toBe('The Da Vinci Code');
    expect(title('Schindlers List')).toBe("Schindler's List");
    expect(title('angels and demons')).toBe('Angels & Demons');
    expect(title('Amelie')).toBe('Amélie');
    expect(title('spiderman no way home')).toBe('Spider-Man: No Way Home');
  });

  it('forgives typos', () => {
    expect(title('Forest Gump')).toBe('Forrest Gump');
    expect(title('Forrest Grump')).toBe('Forrest Gump');
    expect(title('Saving Privte Ryan')).toBe('Saving Private Ryan');
    expect(title('Shindlers Lsit')).toBe("Schindler's List");
    expect(title('Cast Awya')).toBe('Cast Away');
  });

  it('is strict on short titles', () => {
    expect(title('Big')).toBe('Big');
    expect(title('Bog')).toBeNull();
    expect(title('Splsh')).toBe('Splash'); // 6 letters → 1 edit allowed
  });

  it('keeps sequels apart', () => {
    expect(title('Toy Story')).toBe('Toy Story');
    expect(title('Toy Story 2')).toBe('Toy Story 2');
    expect(title('toy story two')).toBe('Toy Story 2');
    expect(title('Toy Story III')).toBe('Toy Story 3');
    expect(title('Toy Story 5')).toBeNull();
    expect(title('Rocky 5')).toBe('Rocky V');
    expect(title('Oceans 11')).toBe("Ocean's Eleven");
    expect(title('Oceans Twelve')).toBe("Ocean's Twelve");
  });

  it('accepts alternative titles', () => {
    expect(title("Harry Potter and the Sorcerer's Stone")).toBe("Harry Potter and the Philosopher's Stone");
    expect(title('Star Wars')).toBe('Star Wars: Episode IV - A New Hope');
    expect(title('The Empire Strikes Back')).toBe('Star Wars: Episode V - The Empire Strikes Back');
  });

  it('accepts a unique subtitle on its own', () => {
    expect(title('Fallout')).toBe('Mission: Impossible – Fallout');
    expect(title('No Way Home')).toBe('Spider-Man: No Way Home');
    expect(title('A New Hope')).toBe('Star Wars: Episode IV - A New Hope');
  });

  it('rejects wrong answers', () => {
    expect(title('Philadelphia')).toBeNull();
    expect(title('Toy')).toBeNull();
    expect(title('Gump')).toBeNull();
    expect(title('')).toBeNull();
    expect(title('!!!')).toBeNull();
  });
});
