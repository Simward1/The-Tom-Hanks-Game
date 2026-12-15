import { describe, expect, it } from 'vitest';
import { pickFour } from '../src/data/pick';
import type { Actor } from '../src/engine/types';

const pool: Actor[] = Array.from({ length: 40 }, (_, i) => ({
  id: i, name: `Actor ${i}`, profilePath: null, tier: i < 10 ? 'A' : 'B',
}));

describe('pickFour', () => {
  it('always offers four different actors, at least two A-list', () => {
    for (let n = 0; n < 500; n++) {
      const four = pickFour(pool, new Set());
      expect(new Set(four.map((a) => a.id)).size).toBe(4);
      expect(four.filter((a) => a.tier === 'A').length).toBeGreaterThanOrEqual(2);
    }
  });
  it('avoids recently shown actors when it can', () => {
    const recent = new Set(pool.filter((a) => a.id % 2 === 0).map((a) => a.id));
    for (let n = 0; n < 200; n++) {
      expect(pickFour(pool, recent).every((a) => !recent.has(a.id))).toBe(true);
    }
  });
  it('falls back to the whole pool if too few fresh A-listers are left', () => {
    const recent = new Set(pool.filter((a) => a.tier === 'A').map((a) => a.id));
    const four = pickFour(pool, recent);
    expect(four.filter((a) => a.tier === 'A').length).toBeGreaterThanOrEqual(2);
  });
});
