// Tidies a film title or a player's guess so the two can be compared fairly (SPEC §5, step 1).

const ROMAN: Record<string, string> = {
  ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9', x: '10',
  xi: '11', xii: '12', xiii: '13', xiv: '14', xv: '15', xvi: '16', xvii: '17',
  xviii: '18', xix: '19', xx: '20',
};

const NUMBER_WORDS: Record<string, string> = {
  one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7',
  eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12', thirteen: '13',
  fourteen: '14', fifteen: '15', sixteen: '16', seventeen: '17', eighteen: '18',
  nineteen: '19', twenty: '20',
};

const LEADING_ARTICLE = /^(the|a|an) /;

/** Lower-cased words separated by single spaces, e.g. "The Da Vinci Code" → "da vinci code". */
export function normalize(input: string): string {
  let s = input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // strip accents
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’‘`]/g, '') // "Schindler's" → "schindlers"
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  s = s
    .split(' ')
    .map((w) => ROMAN[w] ?? NUMBER_WORDS[w] ?? w)
    .join(' ');

  return s.replace(LEADING_ARTICLE, '');
}

/** The same as normalize() with spaces removed, so "Spider Man" and "Spiderman" compare equal. */
export function compact(normalized: string): string {
  return normalized.replace(/ /g, '');
}

/** The numbers in a normalized title, in order, e.g. "toy story 2" → ["2"]. */
export function numbersIn(normalized: string): string[] {
  return normalized.match(/\d+/g) ?? [];
}
