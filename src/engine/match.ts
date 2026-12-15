// Decides which of an actor's films a guess refers to, with leeway for typos (SPEC §5).

import { compact, normalize, numbersIn } from './normalize';
import type { Film } from './types';

interface Form {
  filmId: number;
  key: string; // compact (spaceless) normalized text
  numbers: string;
}

export interface Matcher {
  /** Best-matching film for a guess, or null. `named` breaks ties in favour of films not yet named. */
  match(guess: string, named?: ReadonlySet<number>): Film | null;
}

/** Most typo edits allowed when matching a title of this many (spaceless) characters. */
export function allowedEdits(length: number): number {
  return length <= 4 ? 0 : Math.floor(length / 5);
}

/** Damerau–Levenshtein distance (optimal string alignment): insert, delete, substitute, swap. */
export function editDistance(a: string, b: string, max = Infinity): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  for (let i = 0; i < rows; i++) d[i][0] = i;
  for (let j = 0; j < cols; j++) d[0][j] = j;
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, d[i - 2][j - 2] + 1);
      }
      d[i][j] = v;
    }
  }
  return d[a.length][b.length];
}

/** Splits "Mission: Impossible – Fallout" into ["Mission", "Impossible", "Fallout"]. */
function subtitleParts(title: string): string[] {
  const parts = title.split(/\s*:\s*|\s+[-–—]\s+/).map((p) => p.trim()).filter(Boolean);
  return parts.length > 1 ? parts : [];
}

function toForm(filmId: number, text: string): Form | null {
  const n = normalize(text);
  const key = compact(n);
  if (!key) return null; // e.g. titles in non-Latin scripts
  return { filmId, key, numbers: numbersIn(n).join(' ') };
}

export function createMatcher(films: readonly Film[]): Matcher {
  const byId = new Map(films.map((f) => [f.id, f]));
  const forms: Form[] = [];

  // Full titles: main, original and English alternative titles.
  for (const f of films) {
    const seen = new Set<string>();
    for (const t of [f.title, ...f.altTitles]) {
      const form = toForm(f.id, t);
      if (form && !seen.has(form.key)) {
        seen.add(form.key);
        forms.push(form);
      }
    }
  }

  // Short forms: the part before or after a colon/dash, if it points to only one film.
  const fullKeys = new Map<string, Set<number>>();
  for (const form of forms) {
    if (!fullKeys.has(form.key)) fullKeys.set(form.key, new Set());
    fullKeys.get(form.key)!.add(form.filmId);
  }
  const partOwners = new Map<string, Set<number>>();
  const partForms: Form[] = [];
  for (const f of films) {
    for (const t of [f.title, ...f.altTitles]) {
      for (const part of subtitleParts(t)) {
        const form = toForm(f.id, part);
        if (!form) continue;
        if (!partOwners.has(form.key)) partOwners.set(form.key, new Set());
        partOwners.get(form.key)!.add(f.id);
        partForms.push(form);
      }
    }
  }
  const added = new Set<string>();
  for (const form of partForms) {
    const owners = new Set([...(partOwners.get(form.key) ?? []), ...(fullKeys.get(form.key) ?? [])]);
    const id = `${form.filmId}|${form.key}`;
    if (owners.size === 1 && !added.has(id)) {
      added.add(id);
      forms.push(form);
    }
  }

  return {
    match(guess, named = new Set()) {
      const g = toForm(-1, guess);
      if (!g) return null;

      let best: { film: Film; distance: number } | null = null;
      for (const form of forms) {
        if (form.numbers !== g.numbers) continue; // "Toy Story" never matches "Toy Story 2"
        const limit = allowedEdits(form.key.length);
        const distance = form.key === g.key ? 0 : editDistance(g.key, form.key, limit);
        if (distance > limit) continue;

        const film = byId.get(form.filmId)!;
        if (!best || isBetter(film, distance, best.film, best.distance, named)) {
          best = { film, distance };
        }
      }
      return best?.film ?? null;
    },
  };
}

function isBetter(
  film: Film,
  distance: number,
  current: Film,
  currentDistance: number,
  named: ReadonlySet<number>,
): boolean {
  if (film.id === current.id) return distance < currentDistance;
  if (distance !== currentDistance) return distance < currentDistance;
  const fresh = !named.has(film.id);
  const currentFresh = !named.has(current.id);
  if (fresh !== currentFresh) return fresh;
  return film.popularity > current.popularity;
}
