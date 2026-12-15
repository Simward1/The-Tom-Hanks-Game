import type { Actor, Film } from '../engine/types';

export interface ActorPool {
  generatedAt: string;
  actors: Actor[];
}

/** Where the game gets its actors and films: TMDB in production, built-in samples in demo mode. */
export interface FilmSource {
  readonly demo: boolean;
  loadPool(): Promise<ActorPool>;
  searchActors(query: string): Promise<Actor[]>;
  /** The actor's eligible films (SPEC §3). onProgress reports films loaded so far. */
  loadFilms(actor: Actor, onProgress?: (done: number, total: number) => void): Promise<Film[]>;
}

export const IMAGE_BASE = 'https://image.tmdb.org/t/p/';
