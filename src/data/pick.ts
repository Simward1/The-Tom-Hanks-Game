// Chooses the four actors to offer (SPEC §2.1) and remembers who has been shown recently.

import type { Actor } from '../engine/types';

const RECENT_KEY = 'recentActors';
const RECENT_LIMIT = 100;

/** Four actors in random order, at least two A-list, avoiding recently shown ones when possible. */
export function pickFour(pool: readonly Actor[], recent: ReadonlySet<number>, random = Math.random): Actor[] {
  const fresh = pool.filter((a) => !recent.has(a.id));
  const source = fresh.length >= 4 && fresh.filter(isA).length >= 2 ? fresh : pool;

  const aList = shuffle(source.filter(isA), random);
  const chosen = aList.slice(0, 2);
  const rest = shuffle(
    source.filter((a) => !chosen.includes(a)),
    random,
  );
  chosen.push(...rest.slice(0, 4 - chosen.length));
  return shuffle(chosen, random);
}

const isA = (a: Actor) => a.tier === 'A';

export function shuffle<T>(items: readonly T[], random = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function loadRecent(): Set<number> {
  try {
    return new Set(JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') as number[]);
  } catch {
    return new Set();
  }
}

export function rememberShown(actors: readonly Actor[]): void {
  const list = [...loadRecent()].filter((id) => !actors.some((a) => a.id === id));
  list.push(...actors.map((a) => a.id));
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(-RECENT_LIMIT)));
  } catch {
    // Not critical.
  }
}
