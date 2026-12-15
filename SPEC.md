# The Tom Hanks Game: Spec (v1, single player)

## 1. The game in one paragraph

The player picks an actor, either one of four offered or one they nominate themselves. They say how many of that actor's films they can name (their **bid**). A shared clock then starts, with **10 seconds per film bid**. They type film titles one at a time and are told straight away whether each one is right. Wrong guesses cost nothing except time. The round ends when they've named as many films as they bid or when the clock runs out. They score **1 point per correct film**, and the score is **doubled if they name every film they bid**. At the end they see the films they missed.

## 2. Game flow

### 2.1 Choose an actor
- Four actors are shown, each with a photo and name, in random order.
  - At least **2 of the 4 are A-list** (see §4). The other two are drawn from the whole pool, so they may also be A-list.
  - The last **100 actors the player has been shown** (about 25 games) are skipped when possible. This history is kept on the device.
- **"Show me four others"** draws a fresh set of four. It can be used any number of times.
- **"Pick my own"** opens a search box that suggests matching names as the player types (TMDB people search, actors only).
  - A nominated actor must have at least **3 eligible films** (see §3). If they don't, explain why and ask for someone else.
- After choosing, the player confirms. No information about the actor's film count is shown at this stage.

### 2.2 Make a bid
- The player enters a whole number from **1** up to the **maximum bid**, which is whichever is lower: **20**, or the actor's number of eligible films.
- The screen shows the time they'll get ("5 films = 50 seconds").
- The clock starts when they press **Start**.

### 2.3 Name the films
- There's one text box and one large countdown. On phones the keyboard opens automatically, with autocorrect and auto-capitalisation turned off.
- A row of slots shows progress, e.g. ● ● ○ ○ ○ for 2 of 5 named.
- Each guess gets one of these results:

| Result | What the player sees | Fills a slot? |
|---|---|---|
| **Correct** | ✓, plus the film's poster, its proper title and year ("Toy Story (1995)") | Yes |
| **Incorrect** | ✗ "Not one we know", and the box shakes | No |
| **Already named** | "You've already had that one" | No |

- Incorrect guesses don't use up a slot. The player can keep guessing until time runs out.
- No more guesses are accepted once all the bid slots are filled. You can't name more films than you bid.
- The round ends when (a) all slots are filled, (b) the clock reaches 0, or (c) the player presses **"I'm done"**.

### 2.4 Results
- Score, for example "4 / 5 named: **4 points**", or "5 / 5: **10 points (doubled!)**".
- The films they got right.
- Their incorrect guesses, which is often funny and helps show if the matching was too strict.
- **Films they missed**: all the actor's eligible films they didn't name, **sorted by TMDB popularity (most popular first)**, each with its poster and year. Show the top 20, with a "Show all" option for the rest.
- **Play again** returns to §2.1.

## 3. Which films count ("eligible films")

A film counts for an actor if **all** of these are true:
1. It's a **feature film**. TV series, TV movies and short films are excluded. In practice this means a TMDB *movie* credit that isn't in the "TV Movie" genre and isn't listed as shorter than 40 minutes.
2. The actor is in its **credited cast**. **Voice roles count.** Uncredited roles and cameos are excluded, which means dropping credits whose character name contains "uncredited".
3. It has **already been released**, meaning its release date is on or before today.
4. It isn't an appearance **as themselves** (the character name is "Self", "Himself" or "Herself") or **archive footage**.

Obscure films count. If the player knows it, they get the point. The 1,000-vote threshold in §4 is only used to rate actors, not to check answers.

## 4. Actor pool and the A-list

A build script runs **once a month** and writes `public/data/actors.json`. The game reads that file; it doesn't query TMDB to choose actors.

- **Candidates:** the top ~2,000 people from TMDB's *popular people* list whose main department is Acting, plus anyone in a small hand-picked `extra-actors.json` file. Men and women are included alike.
- For each candidate, count:
  - **well-known films**: English-language eligible films (§3) with **1,000 or more TMDB votes**
  - **leading roles**: well-known films where they are among the **first 3 names billed**
- Tiers:
  - **A-list:** 15 or more well-known films **and** 10 or more leading roles
  - **Pool:** 10 or more well-known films
  - Anyone below that isn't offered, although players can still nominate them (§2.1)
- Result in December 2026: **590 actors in the pool, 239 of them A-list.** The thresholds were tuned by name: the weakest A-listers are stars like Jack Nicholson and Renée Zellweger, and busy supporting actors like Steve Buscemi are in the rest of the pool. Aim to stay roughly in this range. Adjust the thresholds if the numbers land far from this. Each build saves `reports/actors-report.csv` (every actor with their tier and counts) as a download on the GitHub Actions run, for checking who made the cut. With 4 actors per game and the 25-game history, players should rarely see the same face twice in a row.
- A small `exclude-actors.json` lets you remove anyone by hand.

## 5. Matching answers (the typo leeway)

Each guess is compared against every eligible film for the actor. For each film we accept its **main title**, its **original title**, and its **English alternative titles** from TMDB (so both "Philosopher's Stone" and "Sorcerer's Stone" are accepted).

**Step 1: Tidy up** both the guess and the titles:
- lower-case everything, remove accents (é → e), turn "&" into "and"
- remove punctuation, and a leading "the", "a" or "an"
- turn roman numerals into numbers (II → 2), and number words into digits where they're whole words ("two" → 2)
- squash repeated spaces

**Step 2: Find the match**
1. An **exact match** after tidying wins.
2. Otherwise, allow a **close match**. The number of character changes (an extra, missing, wrong or swapped letter) can be up to **1 per 5 characters** of the title, rounded down. Titles of 4 characters or fewer must match exactly.
3. **The numbers must agree.** If the guess and the title contain different numbers, it isn't a match. So "Toy Story" never matches "Toy Story 2", and "Toy Story 3" never matches "Toy Story 4".
4. **Short forms:** if the title has a subtitle after a colon or dash, the part before it or after it alone is accepted, as long as that part points to only one of the actor's films. "Fallout" → *Mission: Impossible – Fallout*.
5. If more than one film matches, the **closest** wins. If two are equally close, a film not yet named is preferred, then the more popular one.

**Step 3: Result:** Correct, Already named (the best match has already been named), or Incorrect.

All the matching rules are kept together in one module, with a test file of real examples: typos, sequels, alternative titles, subtitles, and guesses that should be rejected.

## 6. Technical design

### 6.1 Overview
- **Hosting: GitHub Pages**, the same as Wander Film Connections. It's free, and pushing to `main` updates the site.
- **Everything runs in the browser.** There's no server of our own. The browser talks to TMDB directly.
- **Front end:** a single-page web app built **for phones first**, that also works on desktop. Plain HTML, CSS and TypeScript (built with Vite), with no heavy framework. It can be added to a phone's home screen as an app (manifest + icon, like Wander).
- **TMDB key:** stored as a GitHub secret (`TMDB_API_KEY`) and added to the site when it's built, so it isn't in the source code. It **is still visible** in the published JavaScript to anyone who looks. TMDB keys can only read data, so the worst case is that someone misuses it and we swap it for a new one.
- **Demo mode:** with no key (for example, while developing), the game runs on a small built-in set of sample actors and films, and shows a "Demo data" banner.

### 6.2 Loading data
- **Actor pool:** `public/data/actors.json`. It's built from TMDB by `scripts/build-actors.ts` when the site is deployed, using the rules in §4.
  - The result is cached for a calendar month, and the deploy workflow also runs on the 1st of each month, so the list refreshes monthly.
  - Editing `data/extra-actors.json` or `data/exclude-actors.json` rebuilds it on the next deploy.
- **An actor's films:** loaded when the player confirms an actor, while a "Loading films…" message shows.
  - First the actor's film credits, then the details of each film. The details give the running time and the alternative titles.
  - The result is kept on the device for 24 hours, so replaying the same actor is instant.
  - Running time: films listed as under 40 minutes are excluded. Films with **no** running time listed are included, because obscure films often have none.
  - Credits marked **archive footage** are also excluded.

### 6.3 Clock and cheating
- The clock runs in the browser: the deadline is the bid × 10 seconds after **Start**.
- The answers are loaded into the browser, so a determined player could find them with the browser's developer tools. That's acceptable for single player, because they'd only be cheating themselves.

### 6.4 Code layout and multiplayer later
- `src/engine/` holds the **game engine**: tidying titles, matching answers, which films count, round state and scoring. It's plain TypeScript with no screen or network code, and it's fully covered by tests.
- `src/data/` holds the TMDB client, the demo data and choosing the four actors.
- `src/ui/` holds the screens.
- When multiplayer comes, the engine moves to a server (Cloudflare Workers, Supabase or similar) unchanged. The server would then keep the clock and the answers, which also stops cheating.

## 7. Other requirements
- **TMDB attribution:** TMDB's terms require the TMDB logo and the line *"This product uses the TMDB API but is not endorsed or certified by TMDB."* on an about or footer screen.
- **Accessibility:** large tap targets, good colour contrast, and correct/incorrect shown by **icon and words, not colour alone**. The timer is announced to screen readers at 10 seconds and at 5 seconds remaining.
- **Offline or errors:** if TMDB can't be reached, show a clear "Couldn't reach the film database, try again" message. A dropped connection must never count against the player.

## 8. Not in v1
Multiplayer, accounts, leaderboards, several rounds, choosing a difficulty, and other languages.

## 9. Setup needed from you
1. **A new TMDB API key for this game.** Add it in the repo's settings under *Secrets and variables → Actions*, as a secret named `TMDB_API_KEY`. It's also worth getting a new key for Wander and deleting the old one, because the old key is visible in Wander's public repo.
2. **Turn on GitHub Pages** in the repo's settings under *Pages*, with the source set to **GitHub Actions**.
