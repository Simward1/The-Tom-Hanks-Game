// One round of the game: bid, guesses, clock and scoring (SPEC §2). No screen or network code here,
// so the same engine can later run on a server for multiplayer.

import { createMatcher, type Matcher } from './match';
import type { Actor, Film } from './types';

export const SECONDS_PER_FILM = 10;
export const MAX_BID_CAP = 20;
export const MIN_FILMS = 3;

export type GuessResult =
  | { kind: 'correct'; film: Film }
  | { kind: 'duplicate'; film: Film }
  | { kind: 'incorrect' }
  | { kind: 'closed' }; // round not accepting guesses (not started, finished or out of time)

export type EndReason = 'complete' | 'time' | 'gave-up';

export interface Score {
  bid: number;
  correct: number;
  doubled: boolean;
  points: number;
}

export interface Results {
  score: Score;
  named: Film[];
  wrongGuesses: string[];
  /** Films not named, most popular first. */
  missed: Film[];
  endReason: EndReason;
}

export function maxBid(filmCount: number): number {
  return Math.min(MAX_BID_CAP, filmCount);
}

export function scoreFor(bid: number, correct: number): Score {
  const doubled = bid > 0 && correct === bid;
  return { bid, correct, doubled, points: doubled ? correct * 2 : correct };
}

export class Round {
  readonly actor: Actor;
  readonly films: readonly Film[];
  readonly maxBid: number;

  private readonly matcher: Matcher;
  private _bid = 0;
  private _deadline = 0;
  private readonly named: Film[] = [];
  private readonly namedIds = new Set<number>();
  private readonly wrong: string[] = [];
  private _endReason: EndReason | null = null;

  constructor(actor: Actor, films: readonly Film[]) {
    if (films.length < MIN_FILMS) {
      throw new Error(`${actor.name} needs at least ${MIN_FILMS} films to play`);
    }
    this.actor = actor;
    this.films = films;
    this.maxBid = maxBid(films.length);
    this.matcher = createMatcher(films);
  }

  get bid(): number {
    return this._bid;
  }
  get deadline(): number {
    return this._deadline;
  }
  get started(): boolean {
    return this._bid > 0;
  }
  get finished(): boolean {
    return this._endReason !== null;
  }
  get namedFilms(): readonly Film[] {
    return this.named;
  }

  /** Locks the bid and starts the clock. Returns the deadline (ms since epoch). */
  start(bid: number, now: number): number {
    if (this.started) throw new Error('Round already started');
    if (!Number.isInteger(bid) || bid < 1 || bid > this.maxBid) {
      throw new Error(`Bid must be a whole number from 1 to ${this.maxBid}`);
    }
    this._bid = bid;
    this._deadline = now + bid * SECONDS_PER_FILM * 1000;
    return this._deadline;
  }

  timeLeft(now: number): number {
    return this.started ? Math.max(0, this._deadline - now) : 0;
  }

  guess(text: string, now: number): GuessResult {
    if (!this.started || this.finished) return { kind: 'closed' };
    if (now >= this._deadline) {
      this.finish('time');
      return { kind: 'closed' };
    }
    const trimmed = text.trim();
    if (!trimmed) return { kind: 'incorrect' };

    const film = this.matcher.match(trimmed, this.namedIds);
    if (!film) {
      this.wrong.push(trimmed);
      return { kind: 'incorrect' };
    }
    if (this.namedIds.has(film.id)) return { kind: 'duplicate', film };

    this.named.push(film);
    this.namedIds.add(film.id);
    if (this.named.length >= this._bid) this.finish('complete');
    return { kind: 'correct', film };
  }

  /** Ends the round. Safe to call more than once; the first reason wins. */
  finish(reason: EndReason): void {
    if (!this._endReason) this._endReason = reason;
  }

  results(): Results {
    if (!this._endReason) throw new Error('Round not finished');
    return {
      score: scoreFor(this._bid, this.named.length),
      named: [...this.named],
      wrongGuesses: [...this.wrong],
      missed: this.films
        .filter((f) => !this.namedIds.has(f.id))
        .sort((a, b) => b.popularity - a.popularity),
      endReason: this._endReason,
    };
  }
}
