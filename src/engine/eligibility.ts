// Which TMDB movie credits count as an actor's films (SPEC §3). Shared by the game and the actor-pool script.

export const TV_MOVIE_GENRE = 10770;
export const MIN_RUNTIME = 40;
export const WELL_KNOWN_VOTES = 1000;

/** The fields we use from a TMDB /person/{id}/movie_credits cast entry. */
export interface CastCredit {
  id: number;
  title: string;
  original_title?: string;
  original_language?: string;
  release_date?: string;
  character?: string;
  genre_ids?: number[];
  popularity?: number;
  vote_count?: number;
  poster_path?: string | null;
  order?: number;
}

const SELF = /^(self|himself|herself|themselves|themself)\b/i;
const EXCLUDED_NOTE = /\b(uncredited|archive footage|archival footage)\b/i;

/** Checks that only need the credit itself (no extra TMDB calls). */
export function isEligibleCredit(c: CastCredit, today: string): boolean {
  if (!c.release_date || c.release_date > today) return false;
  if (c.genre_ids?.includes(TV_MOVIE_GENRE)) return false;
  const character = (c.character ?? '').trim();
  if (SELF.test(character)) return false;
  if (EXCLUDED_NOTE.test(character)) return false;
  return true;
}

/** Runtime check, once film details are loaded. Unknown runtime (0/null) counts as eligible. */
export function hasFeatureRuntime(runtime: number | null | undefined): boolean {
  return !runtime || runtime >= MIN_RUNTIME;
}

/** Keeps one credit per film (an actor can have several credits in one film) and applies the credit checks. */
export function eligibleCredits(credits: readonly CastCredit[], today: string): CastCredit[] {
  const byId = new Map<number, CastCredit>();
  for (const c of credits) {
    if (!isEligibleCredit(c, today)) continue;
    const existing = byId.get(c.id);
    // Keep the highest billing (lowest order) for lead-role counting.
    if (!existing || (c.order ?? 99) < (existing.order ?? 99)) byId.set(c.id, c);
  }
  return [...byId.values()];
}

export function todayIso(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}
