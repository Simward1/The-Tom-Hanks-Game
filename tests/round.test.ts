import { describe, expect, it } from 'vitest';
import { Round, maxBid, scoreFor } from '../src/engine/round';
import { eligibleCredits, hasFeatureRuntime } from '../src/engine/eligibility';
import type { Film } from '../src/engine/types';

const actor = { id: 31, name: 'Tom Hanks', profilePath: null };
const films: Film[] = ['Big', 'Splash', 'Cast Away', 'Forrest Gump', 'Apollo 13'].map((t, i) => ({
  id: i + 1, title: t, year: '', posterPath: null, popularity: i, altTitles: [],
}));

describe('scoring', () => {
  it('gives 1 point per film and doubles a full bid', () => {
    expect(scoreFor(5, 4)).toEqual({ bid: 5, correct: 4, doubled: false, points: 4 });
    expect(scoreFor(5, 5)).toEqual({ bid: 5, correct: 5, doubled: true, points: 10 });
    expect(scoreFor(3, 0).points).toBe(0);
  });
  it('caps bids at 20 or the number of films', () => {
    expect(maxBid(100)).toBe(20);
    expect(maxBid(7)).toBe(7);
  });
});

describe('Round', () => {
  it('needs at least 3 films', () => {
    expect(() => new Round(actor, films.slice(0, 2))).toThrow();
  });

  it('plays a full round and doubles the score', () => {
    const r = new Round(actor, films);
    expect(r.guess('Big', 0).kind).toBe('closed'); // not started
    expect(r.start(2, 0)).toBe(20_000);
    expect(r.guess('Philadelphia', 1000).kind).toBe('incorrect');
    expect(r.guess('Big', 2000).kind).toBe('correct');
    expect(r.guess('big', 3000).kind).toBe('duplicate');
    expect(r.guess('Splash', 4000).kind).toBe('correct');
    expect(r.finished).toBe(true);
    expect(r.guess('Cast Away', 5000).kind).toBe('closed'); // no more than the bid
    const res = r.results();
    expect(res.score.points).toBe(4);
    expect(res.endReason).toBe('complete');
    expect(res.wrongGuesses).toEqual(['Philadelphia']);
    expect(res.missed.map((f) => f.title)).toEqual(['Apollo 13', 'Forrest Gump', 'Cast Away']);
  });

  it('stops at the deadline', () => {
    const r = new Round(actor, films);
    r.start(3, 0);
    expect(r.guess('Big', 29_999).kind).toBe('correct');
    expect(r.guess('Splash', 30_000).kind).toBe('closed');
    expect(r.finished).toBe(true);
    expect(r.results()).toMatchObject({ endReason: 'time', score: { correct: 1, points: 1 } });
  });

  it('rejects bids out of range', () => {
    const r = new Round(actor, films);
    expect(() => r.start(0, 0)).toThrow();
    expect(() => r.start(6, 0)).toThrow();
    expect(() => r.start(2.5, 0)).toThrow();
  });
});

describe('eligibility', () => {
  const today = '2026-12-15';
  it('filters credits', () => {
    const credits = [
      { id: 1, title: 'Big', release_date: '1988-06-03', character: 'Josh', order: 0 },
      { id: 1, title: 'Big', release_date: '1988-06-03', character: 'Narrator', order: 5 },
      { id: 2, title: 'Future', release_date: '2027-05-01', character: 'X' },
      { id: 3, title: 'No date', character: 'X' },
      { id: 4, title: 'TV film', release_date: '2000-01-01', character: 'X', genre_ids: [10770] },
      { id: 5, title: 'Doc', release_date: '2000-01-01', character: 'Himself' },
      { id: 6, title: 'Cameo', release_date: '2000-01-01', character: 'Man (uncredited)' },
      { id: 7, title: 'Old clips', release_date: '2000-01-01', character: 'Self (archive footage)' },
      { id: 8, title: 'Voice role', release_date: '1995-11-22', character: 'Woody (voice)' },
    ];
    const out = eligibleCredits(credits, today);
    expect(out.map((c) => c.id).sort()).toEqual([1, 8]);
    expect(out.find((c) => c.id === 1)?.order).toBe(0);
  });
  it('checks runtime, allowing unknown', () => {
    expect(hasFeatureRuntime(90)).toBe(true);
    expect(hasFeatureRuntime(22)).toBe(false);
    expect(hasFeatureRuntime(0)).toBe(true);
    expect(hasFeatureRuntime(null)).toBe(true);
  });
});
