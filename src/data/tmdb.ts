// Talks to TMDB from the browser (SPEC §6.2).

import {
  eligibleCredits,
  hasFeatureRuntime,
  todayIso,
  type CastCredit,
} from '../engine/eligibility';
import type { Actor, Film } from '../engine/types';
import type { ActorPool, FilmSource } from './source';

const API = 'https://api.themoviedb.org/3';
const CACHE_PREFIX = 'films:v1:';
const CACHE_MS = 24 * 60 * 60 * 1000;
const ENGLISH_COUNTRIES = new Set(['US', 'GB', 'AU', 'CA', 'IE', 'NZ']);

interface MovieDetails {
  runtime: number | null;
  original_title?: string;
  original_language?: string;
  alternative_titles?: { titles: { iso_3166_1: string; title: string }[] };
}

export class TmdbSource implements FilmSource {
  readonly demo = false;
  constructor(private readonly apiKey: string) {}

  private async get<T>(path: string, params: Record<string, string> = {}, attempt = 0): Promise<T> {
    const qs = new URLSearchParams({ api_key: this.apiKey, ...params });
    const res = await fetch(`${API}${path}?${qs}`);
    if (res.status === 429 && attempt < 4) {
      await sleep(500 * 2 ** attempt);
      return this.get(path, params, attempt + 1);
    }
    if (!res.ok) throw new Error(`TMDB ${res.status} for ${path}`);
    return res.json() as Promise<T>;
  }

  async loadPool(): Promise<ActorPool> {
    const res = await fetch('data/actors.json');
    if (!res.ok) throw new Error('Actor list missing');
    return res.json();
  }

  async searchActors(query: string): Promise<Actor[]> {
    const data = await this.get<{
      results: { id: number; name: string; profile_path: string | null; known_for_department?: string }[];
    }>('/search/person', { query, include_adult: 'false', language: 'en-US' });
    return data.results
      .filter((p) => p.known_for_department === 'Acting')
      .slice(0, 8)
      .map((p) => ({ id: p.id, name: p.name, profilePath: p.profile_path }));
  }

  async loadFilms(actor: Actor, onProgress?: (done: number, total: number) => void): Promise<Film[]> {
    const cached = readCache(actor.id);
    if (cached) return cached;

    const credits = await this.get<{ cast: CastCredit[] }>(`/person/${actor.id}/movie_credits`, {
      language: 'en-US',
    });
    const candidates = eligibleCredits(credits.cast, todayIso());

    let done = 0;
    onProgress?.(0, candidates.length);
    const films = await mapLimit(candidates, 8, async (c) => {
      const d = await this.get<MovieDetails>(`/movie/${c.id}`, {
        append_to_response: 'alternative_titles',
        language: 'en-US',
      }).catch(() => null); // a failed detail lookup shouldn't lose the film
      onProgress?.(++done, candidates.length);
      if (d && !hasFeatureRuntime(d.runtime)) return null;
      return toFilm(c, d);
    });

    const result = films.filter((f): f is Film => f !== null);
    writeCache(actor.id, result);
    return result;
  }
}

function toFilm(c: CastCredit, d: MovieDetails | null): Film {
  const alt = new Set<string>();
  const original = d?.original_title ?? c.original_title;
  if (original && original !== c.title) alt.add(original);
  for (const t of d?.alternative_titles?.titles ?? []) {
    if (ENGLISH_COUNTRIES.has(t.iso_3166_1) && t.title !== c.title) alt.add(t.title);
  }
  return {
    id: c.id,
    title: c.title,
    year: c.release_date?.slice(0, 4) ?? '',
    posterPath: c.poster_path ?? null,
    popularity: c.popularity ?? 0,
    altTitles: [...alt],
  };
}

function readCache(actorId: number): Film[] | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + actorId);
    if (!raw) return null;
    const { at, films } = JSON.parse(raw) as { at: number; films: Film[] };
    return Date.now() - at < CACHE_MS ? films : null;
  } catch {
    return null;
  }
}

function writeCache(actorId: number, films: Film[]): void {
  try {
    localStorage.setItem(CACHE_PREFIX + actorId, JSON.stringify({ at: Date.now(), films }));
  } catch {
    // Storage full or blocked: clear old film caches and carry on without caching.
    Object.keys(localStorage)
      .filter((k) => k.startsWith(CACHE_PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  }
}

export async function mapLimit<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return out;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
