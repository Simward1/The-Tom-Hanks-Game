// The screens (SPEC §2): choose an actor → loading → bid → play → results.

import { MIN_FILMS, Round, SECONDS_PER_FILM, type Results } from '../engine/round';
import type { Actor, Film } from '../engine/types';
import { loadRecent, pickFour, rememberShown } from '../data/pick';
import { IMAGE_BASE, type ActorPool, type FilmSource } from '../data/source';

const MISSED_SHOWN = 20;

export class App {
  private pool: ActorPool | null = null;
  private four: Actor[] = [];
  private notice = '';
  private timer = 0;

  constructor(
    private readonly root: HTMLElement,
    private readonly source: FilmSource,
  ) {}

  async start(): Promise<void> {
    this.show(`<p class="centre muted">Loading actors…</p>`);
    try {
      this.pool = await this.source.loadPool();
    } catch {
      this.showError("Couldn't load the list of actors.", () => this.start());
      return;
    }
    this.drawFour();
    this.choose();
  }

  // ---------- Choose an actor ----------

  private drawFour(): void {
    this.four = pickFour(this.pool!.actors, loadRecent());
    rememberShown(this.four);
  }

  private choose(): void {
    clearInterval(this.timer);
    this.show(`
      <header class="intro">
        <h1>The Tom Hanks Game</h1>
        <p>Pick an actor. Say how many of their films you can name. You get ${SECONDS_PER_FILM} seconds per film.</p>
      </header>
      ${this.notice ? `<p class="notice" role="alert">${esc(this.notice)}</p>` : ''}
      <ul class="actors">
        ${this.four
          .map(
            (a, i) => `
          <li><button class="actor" data-i="${i}">
            ${photo(a)}<span class="name">${esc(a.name)}</span>
          </button></li>`,
          )
          .join('')}
      </ul>
      <button class="secondary wide" id="others">Show me four others</button>
      <section class="own">
        <label for="own-q">Or pick your own actor</label>
        <input id="own-q" type="search" placeholder="Start typing a name…" autocomplete="off"
          autocorrect="off" autocapitalize="off" spellcheck="false">
        <ul class="suggestions" id="own-list" aria-live="polite"></ul>
      </section>
    `);
    this.notice = '';

    this.root.querySelectorAll<HTMLButtonElement>('.actor').forEach((b) =>
      b.addEventListener('click', () => this.loadActor(this.four[Number(b.dataset.i)])),
    );
    this.$('#others').addEventListener('click', () => {
      this.drawFour();
      this.choose();
    });

    const input = this.$<HTMLInputElement>('#own-q');
    const list = this.$('#own-list');
    let pending = 0;
    let latest = 0;
    input.addEventListener('input', () => {
      clearTimeout(pending);
      const q = input.value.trim();
      if (q.length < 2) {
        list.innerHTML = '';
        return;
      }
      pending = window.setTimeout(async () => {
        const ticket = ++latest;
        let results: Actor[] = [];
        try {
          results = await this.source.searchActors(q);
        } catch {
          if (ticket === latest) list.innerHTML = `<li class="muted">Couldn't search right now. Try again.</li>`;
          return;
        }
        if (ticket !== latest) return;
        list.innerHTML = results.length
          ? results
              .map((a, i) => `<li><button class="suggestion" data-i="${i}">${photo(a, 'small')}${esc(a.name)}</button></li>`)
              .join('')
          : `<li class="muted">No actors found.</li>`;
        list.querySelectorAll<HTMLButtonElement>('.suggestion').forEach((b) =>
          b.addEventListener('click', () => this.loadActor(results[Number(b.dataset.i)])),
        );
      }, 300);
    });
  }

  // ---------- Loading films ----------

  private async loadActor(actor: Actor): Promise<void> {
    this.show(`
      <div class="centre">
        ${photo(actor, 'large')}
        <p>Loading ${esc(actor.name)}'s films…</p>
        <div class="progress"><div id="progress-bar"></div></div>
      </div>
    `);
    const bar = this.$('#progress-bar');
    let films: Film[];
    try {
      films = await this.source.loadFilms(actor, (done, total) => {
        bar.style.width = `${total ? (done / total) * 100 : 100}%`;
      });
    } catch {
      this.showError("Couldn't reach the film database. Try again.", () => this.loadActor(actor));
      return;
    }
    if (films.length < MIN_FILMS) {
      this.notice = `${actor.name} doesn't have enough films for a round (at least ${MIN_FILMS} needed). Pick someone else.`;
      this.choose();
      return;
    }
    this.bid(new Round(actor, films));
  }

  // ---------- Bid ----------

  private bid(round: Round): void {
    const initial = Math.min(5, round.maxBid);
    this.show(`
      <div class="centre">
        ${photo(round.actor, 'large')}
        <h2>${esc(round.actor.name)}</h2>
        <p>How many of their films can you name?</p>
        <div class="stepper">
          <button class="step" id="minus" aria-label="One fewer">−</button>
          <input id="bid" type="number" inputmode="numeric" min="1" max="${round.maxBid}" value="${initial}"
            aria-label="Number of films">
          <button class="step" id="plus" aria-label="One more">+</button>
        </div>
        <p class="muted" id="bid-help"></p>
        <button class="primary wide" id="start">Start the clock</button>
        <button class="link" id="back">Choose a different actor</button>
      </div>
    `);
    const input = this.$<HTMLInputElement>('#bid');
    const help = this.$('#bid-help');
    const startBtn = this.$<HTMLButtonElement>('#start');
    const value = () => Number(input.value);
    const valid = () => Number.isInteger(value()) && value() >= 1 && value() <= round.maxBid;
    const update = () => {
      startBtn.disabled = !valid();
      help.textContent = valid()
        ? `${value()} ${value() === 1 ? 'film' : 'films'} = ${value() * SECONDS_PER_FILM} seconds. Up to ${round.maxBid}.`
        : `Choose a number from 1 to ${round.maxBid}.`;
    };
    const nudge = (d: number) => {
      const v = Number.isInteger(value()) ? value() : initial;
      input.value = String(Math.min(round.maxBid, Math.max(1, v + d)));
      update();
    };
    input.addEventListener('input', update);
    this.$('#minus').addEventListener('click', () => nudge(-1));
    this.$('#plus').addEventListener('click', () => nudge(1));
    this.$('#back').addEventListener('click', () => this.choose());
    startBtn.addEventListener('click', () => valid() && this.play(round, value()));
    update();
  }

  // ---------- Play ----------

  private play(round: Round, bid: number): void {
    round.start(bid, Date.now());
    const total = bid * SECONDS_PER_FILM * 1000;
    this.show(`
      <div class="play">
        <div class="play-head">
          <span class="who">${esc(round.actor.name)}</span>
          <span class="clock" id="clock" aria-hidden="true"></span>
        </div>
        <div class="timebar"><div id="timebar"></div></div>
        <ol class="slots" id="slots" aria-label="Films named"></ol>
        <form id="guess-form" autocomplete="off">
          <input id="guess" type="text" placeholder="Type a film title" aria-label="Film title"
            autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">
          <button class="primary" type="submit">Go</button>
        </form>
        <p class="feedback" id="feedback" aria-live="polite"></p>
        <p class="sr-only" id="time-announce" aria-live="assertive"></p>
        <ul class="named" id="named"></ul>
        <button class="link" id="done">I'm done</button>
      </div>
    `);

    const input = this.$<HTMLInputElement>('#guess');
    const feedback = this.$('#feedback');
    const announced = new Set<number>();

    const drawSlots = () => {
      const n = round.namedFilms.length;
      this.$('#slots').innerHTML = Array.from(
        { length: bid },
        (_, i) => `<li class="${i < n ? 'filled' : ''}"><span class="sr-only">${i < n ? 'named' : 'empty'}</span></li>`,
      ).join('');
      this.$('#slots').setAttribute('aria-label', `${n} of ${bid} films named`);
    };

    const tick = () => {
      const left = round.timeLeft(Date.now());
      const secs = Math.ceil(left / 1000);
      this.$('#clock').textContent = `${secs}s`;
      this.$('#clock').classList.toggle('urgent', secs <= 5);
      this.$('#timebar').style.width = `${(left / total) * 100}%`;
      for (const mark of [10, 5]) {
        if (secs === mark && total > mark * 1000 && !announced.has(mark)) {
          announced.add(mark);
          this.$('#time-announce').textContent = `${mark} seconds left`;
        }
      }
      if (left <= 0) {
        round.finish('time');
        this.results(round.results());
      }
    };

    this.$('#guess-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value;
      if (!text.trim()) return;
      const result = round.guess(text, Date.now());
      input.value = '';
      feedback.classList.remove('good', 'bad', 'shake');
      void feedback.offsetWidth; // restart the shake animation
      switch (result.kind) {
        case 'correct':
          feedback.innerHTML = `<span aria-hidden="true">✓</span> Correct: ${esc(filmLabel(result.film))}`;
          feedback.classList.add('good');
          this.$('#named').insertAdjacentHTML('afterbegin', filmItem(result.film));
          drawSlots();
          break;
        case 'duplicate':
          feedback.textContent = `You've already had ${filmLabel(result.film)}`;
          break;
        case 'incorrect':
          feedback.innerHTML = `<span aria-hidden="true">✗</span> Not one we know`;
          feedback.classList.add('bad', 'shake');
          input.classList.remove('shake');
          void input.offsetWidth;
          input.classList.add('shake');
          break;
        case 'closed':
          break;
      }
      if (round.finished) this.results(round.results());
      else input.focus(); // keep the phone keyboard open
    });

    this.$('#done').addEventListener('click', () => {
      round.finish('gave-up');
      this.results(round.results());
    });

    drawSlots();
    tick();
    this.timer = window.setInterval(tick, 100);
    input.focus();
  }

  // ---------- Results ----------

  private results(r: Results): void {
    clearInterval(this.timer);
    const { score } = r;
    const headline =
      r.endReason === 'complete' ? 'You did it!' : r.endReason === 'time' ? "Time's up!" : 'Round over';
    const missedList = (films: Film[]) => films.map(filmItem).join('');
    this.show(`
      <div class="results">
        <h2>${headline}</h2>
        <p class="score">
          <span class="points">${score.points}</span> ${score.points === 1 ? 'point' : 'points'}
        </p>
        <p class="centre">${score.correct} of ${score.bid} named${score.doubled ? ' <strong class="doubled">Doubled!</strong>' : ''}</p>

        ${r.named.length ? `<h3>You named</h3><ul class="named">${r.named.map(filmItem).join('')}</ul>` : ''}

        ${r.wrongGuesses.length ? `<h3>Not quite</h3><ul class="chips">${r.wrongGuesses.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>` : ''}

        ${
          r.missed.length
            ? `<h3>Films you could have named</h3>
               <ul class="named" id="missed">${missedList(r.missed.slice(0, MISSED_SHOWN))}</ul>
               ${r.missed.length > MISSED_SHOWN ? `<button class="link" id="all">Show all ${r.missed.length}</button>` : ''}`
            : ''
        }
        <button class="primary wide" id="again">Play again</button>
      </div>
    `);
    this.root.querySelector('#all')?.addEventListener('click', (e) => {
      this.$('#missed').innerHTML = missedList(r.missed);
      (e.currentTarget as HTMLElement).remove();
    });
    this.$('#again').addEventListener('click', () => {
      this.drawFour();
      this.choose();
    });
    window.scrollTo(0, 0);
  }

  // ---------- Helpers ----------

  private show(html: string): void {
    this.root.innerHTML = html;
  }

  private showError(message: string, retry: () => void): void {
    clearInterval(this.timer);
    this.show(`
      <div class="centre">
        <p class="notice" role="alert">${esc(message)}</p>
        <button class="primary" id="retry">Try again</button>
        ${this.pool ? `<button class="link" id="home">Back to actors</button>` : ''}
      </div>
    `);
    this.$('#retry').addEventListener('click', retry);
    this.root.querySelector('#home')?.addEventListener('click', () => this.choose());
  }

  private $<T extends HTMLElement = HTMLElement>(selector: string): T {
    return this.root.querySelector<T>(selector)!;
  }
}

function filmLabel(f: Film): string {
  return f.year ? `${f.title} (${f.year})` : f.title;
}

function filmItem(f: Film): string {
  const poster = f.posterPath
    ? `<img src="${IMAGE_BASE}w92${f.posterPath}" alt="" loading="lazy">`
    : `<span class="no-poster" aria-hidden="true">🎬</span>`;
  return `<li>${poster}<span>${esc(f.title)}${f.year ? ` <span class="muted">(${f.year})</span>` : ''}</span></li>`;
}

function photo(a: Actor, size: 'small' | 'normal' | 'large' = 'normal'): string {
  const cls = `photo ${size}`;
  if (a.profilePath) {
    const w = size === 'small' ? 'w45' : 'w185';
    return `<img class="${cls}" src="${IMAGE_BASE}${w}${a.profilePath}" alt="">`;
  }
  const initials = a.name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('');
  return `<span class="${cls} initials" aria-hidden="true">${esc(initials)}</span>`;
}

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
