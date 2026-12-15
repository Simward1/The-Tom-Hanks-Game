# The Tom Hanks Game

Pick an actor, say how many of their films you can name, then name them against the clock
(10 seconds per film). The full rules and design are in [SPEC.md](SPEC.md).

## Running it locally

```sh
npm install
npm run dev        # demo mode: a few built-in actors, no TMDB key needed
npm test           # engine tests (matching, scoring, rounds, actor picking)
```

To use real TMDB data locally, put your key in `.env.local`:

```
VITE_TMDB_API_KEY=your-key
```

and build the actor pool once (it takes a couple of minutes):

```sh
TMDB_API_KEY=your-key npm run build:actors
```

## Publishing

Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes the site to
GitHub Pages. It needs:

1. A repository secret `TMDB_API_KEY` (Settings → Secrets and variables → Actions). Without it the site
   is published in demo mode.
2. GitHub Pages turned on with the source set to **GitHub Actions** (Settings → Pages).

The actor pool is rebuilt on the 1st of each month, or on the next deploy after `data/extra-actors.json`
or `data/exclude-actors.json` changes.

## Layout

- `src/engine/`: the game rules (no screens, no network), ready to move to a server for multiplayer
- `src/data/`: TMDB client, demo data, choosing the four actors
- `src/ui/`: the screens
- `scripts/build-actors.ts`: builds the actor pool (A-list rules in SPEC §4)
