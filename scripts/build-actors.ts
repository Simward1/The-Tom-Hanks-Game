// Builds public/data/actors.json, the pool of actors the game offers (SPEC §4).
// Run with TMDB_API_KEY set: `npm run build:actors`.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { eligibleCredits, todayIso, WELL_KNOWN_VOTES, type CastCredit } from '../src/engine/eligibility';
import type { Actor } from '../src/engine/types';
import { mapLimit } from '../src/data/tmdb';

const API = 'https://api.themoviedb.org/3';
const POPULAR_PAGES = 100; // 20 people per page → top ~2,000
const A_LIST = { wellKnown: 15, leads: 10 };
const POOL = { wellKnown: 10 };
const LEAD_ORDER = 2; // billing positions 0–2 = top 3

const key = process.env.TMDB_API_KEY;
if (!key) {
  console.error('TMDB_API_KEY is not set');
  process.exit(1);
}

async function get<T>(path: string, params: Record<string, string> = {}, attempt = 0): Promise<T> {
  const qs = new URLSearchParams({ api_key: key!, ...params });
  const res = await fetch(`${API}${path}?${qs}`);
  if ((res.status === 429 || res.status >= 500) && attempt < 5) {
    await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    return get(path, params, attempt + 1);
  }
  if (!res.ok) throw new Error(`TMDB ${res.status} for ${path}`);
  return res.json() as Promise<T>;
}

interface Person {
  id: number;
  name: string;
  profile_path: string | null;
  known_for_department?: string;
  adult?: boolean;
}

const readList = (file: string): (string | number)[] =>
  (JSON.parse(readFileSync(file, 'utf8')) as { actors: (string | number)[] }).actors;

async function main() {
  const candidates = new Map<number, Person>();

  // 1. TMDB's popular people (actors only).
  const pages = Array.from({ length: POPULAR_PAGES }, (_, i) => i + 1);
  await mapLimit(pages, 5, async (page) => {
    const data = await get<{ results: Person[] }>('/person/popular', { page: String(page), language: 'en-US' });
    for (const p of data.results) {
      if (p.known_for_department === 'Acting' && !p.adult) candidates.set(p.id, p);
    }
  });
  console.log(`Popular people (acting): ${candidates.size}`);

  // 2. Hand-picked extras, looked up by name.
  const extras = readList('data/extra-actors.json') as string[];
  await mapLimit(extras, 5, async (name) => {
    const data = await get<{ results: Person[] }>('/search/person', { query: name, include_adult: 'false' });
    const hit = data.results.find((p) => p.known_for_department === 'Acting');
    if (hit) candidates.set(hit.id, hit);
    else console.warn(`  Extra actor not found: ${name}`);
  });
  console.log(`With extras: ${candidates.size}`);

  // 3. Exclusions.
  const exclude = readList('data/exclude-actors.json');
  for (const p of [...candidates.values()]) {
    if (exclude.includes(p.id) || exclude.includes(p.name)) candidates.delete(p.id);
  }

  // 4. Rate each candidate on their well-known films.
  const today = todayIso();
  const rated = await mapLimit([...candidates.values()], 10, async (p) => {
    const { cast } = await get<{ cast: CastCredit[] }>(`/person/${p.id}/movie_credits`, { language: 'en-US' });
    const wellKnown = eligibleCredits(cast, today).filter(
      (c) => (c.vote_count ?? 0) >= WELL_KNOWN_VOTES && c.original_language === 'en',
    );
    const leads = wellKnown.filter((c) => (c.order ?? 99) <= LEAD_ORDER).length;
    return { p, wellKnown: wellKnown.length, leads };
  });

  const actors: Actor[] = [];
  const report: string[] = ['name,tmdb_id,tier,well_known_films,leading_roles'];
  rated.sort((a, b) => b.wellKnown - a.wellKnown || b.leads - a.leads);
  for (const { p, wellKnown, leads } of rated) {
    if (wellKnown < POOL.wellKnown) continue;
    const tier = wellKnown >= A_LIST.wellKnown && leads >= A_LIST.leads ? 'A' : 'B';
    actors.push({ id: p.id, name: p.name, profilePath: p.profile_path, tier });
    report.push([csv(p.name), p.id, tier, wellKnown, leads].join(','));
  }
  actors.sort((a, b) => a.name.localeCompare(b.name));

  // Show who sits at the edges of each tier, for tuning the thresholds.
  const rows = report.slice(1);
  const aRows = rows.filter((r) => r.includes(',A,'));
  const bRows = rows.filter((r) => r.includes(',B,'));
  const show = (label: string, list: string[]) => console.log(`\n${label}\n  ${list.join('\n  ')}`);
  show('Top of the A-list:', aRows.slice(0, 15));
  show('Bottom of the A-list:', aRows.slice(-25));
  show('Top of the rest of the pool:', bRows.slice(0, 25));
  show('Bottom of the pool:', bRows.slice(-25));
  console.log('');

  const aCount = actors.filter((a) => a.tier === 'A').length;
  console.log(`Pool: ${actors.length} actors, ${aCount} A-list`);
  if (aCount < 2 || actors.length < 4) throw new Error('Pool too small to play');

  mkdirSync('public/data', { recursive: true });
  writeFileSync('public/data/actors.json', JSON.stringify({ generatedAt: new Date().toISOString(), actors }));
  console.log('Wrote public/data/actors.json');

  // A readable list for checking who made the cut (not published with the site).
  mkdirSync('reports', { recursive: true });
  writeFileSync('reports/actors-report.csv', report.join('\n') + '\n');
  console.log('Wrote reports/actors-report.csv');
}

const csv = (s: string) => (/[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
