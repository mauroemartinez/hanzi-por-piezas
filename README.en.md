# Hanzi por piezas

[Español](README.md) · **English**

[![Tests](https://github.com/mauroemartinez/hanzi-por-piezas/actions/workflows/tests.yml/badge.svg)](https://github.com/mauroemartinez/hanzi-por-piezas/actions/workflows/tests.yml)
[![Deploy](https://github.com/mauroemartinez/hanzi-por-piezas/actions/workflows/pages.yml/badge.svg)](https://github.com/mauroemartinez/hanzi-por-piezas/actions/workflows/pages.yml)
[![License](https://img.shields.io/badge/license-AGPL--3.0-blue?style=flat-square)](LICENSE)
![Last commit](https://img.shields.io/github/last-commit/mauroemartinez/hanzi-por-piezas?style=flat-square&label=last%20commit)

<!-- lenguajes:inicio -->
![JavaScript 79.6%](https://img.shields.io/badge/JavaScript-79.6%25-f1e05a?style=flat-square&logo=javascript&logoColor=black)
![CSS 11.3%](https://img.shields.io/badge/CSS-11.3%25-663399?style=flat-square&logo=css&logoColor=white)
![Python 5.2%](https://img.shields.io/badge/Python-5.2%25-3572A5?style=flat-square&logo=python&logoColor=white)
![HTML 1.7%](https://img.shields.io/badge/HTML-1.7%25-e34c26?style=flat-square&logo=html5&logoColor=white)
![PLpgSQL 1.6%](https://img.shields.io/badge/PLpgSQL-1.6%25-336790?style=flat-square&logo=postgresql&logoColor=white)
![TypeScript 0.7%](https://img.shields.io/badge/TypeScript-0.7%25-3178c6?style=flat-square&logo=typescript&logoColor=white)
<!-- lenguajes:fin -->

*Hanzi por piezas* ("hanzi piece by piece") is a site for learning Mandarin
Chinese in which **no word appears before its characters, and no character
before the pieces it is written with**. Within each level, the list follows
frequency order. The interface is in Spanish; meanings can be shown in Spanish
or English.

Author: [github.com/mauroemartinez](https://github.com/mauroemartinez)

**Use it:** <https://mauroemartinez.github.io/hanzi-por-piezas/> · **Join in:** [how to contribute](CONTRIBUTING.md) (in Spanish) · **What's next:** [ROADMAP](ROADMAP.md) · **How it's built:** [code map](docs/arquitectura.md)

> This is a translation of the Spanish [README](README.md), which is the main
> version. The rest of the documentation is in Spanish.

## What it has

- **13,141 items in study order**: the HSK 3.0 words (2026 syllabus, levels 1 to
  7-9), the 3,034 characters they use and the 208 pieces (components) that recur
  in them. A final "Extra" stage gathers words from older HSK lists that the new
  syllabus left out.
- **Strokes** for every character: the glyph is drawn with each piece in its own
  color, the stroke-order animation can be played, and you can practice drawing.
- **Spaced repetition** with the FSRS-4.5 algorithm: each card comes back just
  before you would forget it. Review by recognizing or by writing from memory.
  Each day's review is shuffled (an item never sits next to its pieces), the last
  grade can be undone, and "Hoy" (Today) shows how much review is coming this week.
- **Meanings in English or Spanish**. Spanish covers HSK stages 1 to 4 and every
  piece (2,843 items), plus etymology hints for their characters (1,152); the
  rest is shown in English.
- **Game**: XP and levels, a daily goal, a day streak with rest days (one earned
  every 3 days in a row, up to 3, each covering a day without study), a correct-
  answer streak in review, and twenty-two medals. Everything is computed from
  the cards.
- **Comfortable study**: swipe the card (right "Good", left "Again"), go back to
  the previous card, full or simple cards, automatic pronunciation, starred
  favorites, and reviews of favorites and hard cards.
- **Rules**: a section explains everything in detail, from reviews to streaks.
- **Idioms and sayings** (from the list or the "Phrase of the day"): chengyu,
  sayings and wishes with their story, marked once you know their characters.
- **Companions**: you start with 小饺, a dumpling that grows through five forms as
  you study, changes mood with the day and talks to you in Chinese when tapped.
  When it reaches its last form, 小包 (bao), 圆圆 (tangyuan) and 饼饼 (mooncake)
  join, each with its own level.
- **Games**: 配对 Pairs (match each character with its meaning) and 拼字 Build
  (pick the pieces that make a character). Free practice with what you already
  learned: they don't change reviews or the streak.
- **Chinese reads in Chinese**: names, celebrations and medals show characters on
  top, pinyin below, and the translation in Spanish or English.
- **Offline and installable**: the site keeps a copy on the device and can be
  installed from the browser. In Settings you can download every stroke file and
  choose the voice and speed of the pronunciation ([how to add Mandarin voices](docs/voces.md), in Spanish).
- **Profile**: XP, cards, medals, a streak calendar with 火 (you studied) and 冰
  (rest day), and an optional XP leaderboard.
- **Account**: sign in with Google (or with an email code) and your progress is
  saved in the cloud and follows you on any device. If you already studied in that
  browser, it is uploaded automatically when you sign in. Without an account,
  everything stays in the browser.
- **Grammar and sounds**: simple and more advanced examples with usage, pinyin and
  translation. Compare recorded syllables and listen to sentences with a Mandarin
  voice from your device.
- **Simplified or traditional script**: choose which form comes first in
  Settings. You can search by either and practice the one you chose if it has
  strokes.
- **Report errors** from Settings or from a card: it opens your email app with the
  hanzi and pinyin filled in for you to check before sending.
- **Search** by character, by meaning or by pinyin: without tones (`hao`), with
  tone numbers (`hao3`, `zai4jian4`) and with `v` instead of `ü` (`nv`).
- **Safer saving**: backups are validated, the app warns if the browser cannot
  save, and undo and reset are synchronized across tabs.

## How to use it

It is published at <https://mauroemartinez.github.io/hanzi-por-piezas/>. Every
push to `main` publishes it again (`.github/workflows/pages.yml`).

To run it on your computer, the `app/` folder is the whole site. Open
`app/index.html`, or serve it:

```
python -I build/serve.py
```

and open <http://localhost:8765>. It is like `python -m http.server`, but without
caching: reloading always shows what is on disk.

The published site can be installed from the browser and works offline. Fonts
and recorded syllables are fetched from the internet; offline, system fonts and
the device voice are used.

## How the order is built

`build/build_data.py` generates `app/data.js`, `app/es.js`, `app/strokes/` and
`app/strokes-traditional/`:

1. It takes the words of each HSK level ordered by frequency.
2. Before each word it emits the characters still missing, and before each
   character, its pieces (following the Make Me a Hanzi decomposition).
3. A piece that is not an HSK character only enters if it is reused in two or
   more characters. Characters of up to three strokes and simple pictographs
   (日, 月, 木…) are learned whole.

Hand-curated content lives in `build/`: piece glosses (`pieces.json`), Spanish
meanings (`es.json`), Spanish etymology hints (`es_etymology.json`), idioms
(`frases.json`) and example sentences (`ejemplos.json`). The source dictionaries
(36 MB) are not in the repository; the Spanish README has the commands to
download them and regenerate the data.

## Tests

```
node tests/data.mjs          # curriculum, order, translations and stroke files
node build/check_frases.mjs  # idioms and example sentences
node tests/e2e.mjs           # the app in a headless Chrome or Edge, used like a person
```

`tests/e2e.mjs` searches, learns, reviews, undoes a grade, writes a character
with the pointer, works in two tabs at once, signs in against a simulated
Supabase and checks that study fits one screen from 320×568 to 1366×768. It only
needs Node 22 or newer and Python, starts its own server and uses a temporary
browser profile. It never talks to the real Supabase project. To run one section:
`node tests/e2e.mjs juegos cuenta`. GitHub Actions runs everything on each pull
request and push to `main`.

### Accounts, cloud progress and leaderboard

They use a Supabase project dedicated to the app. The step-by-step guide (create
the project, run `supabase/schema.sql`, enable Google, add the keys) is in
[supabase/README.md](supabase/README.md) (in Spanish). The app only carries the
URL and the **publishable key**, in `app/community-config.js`. Without them, the
app works the same and keeps everything in the browser.

Viewing the leaderboard needs nothing; publishing a score requires signing in.

## Supporting the project

Hanzi por piezas is free, open source and ad-free. You can help with or without
coding:

- **Report an error** or an odd translation: from Settings or any card, or with an
  [issue](https://github.com/mauroemartinez/hanzi-por-piezas/issues/new/choose).
- **Translate** what is missing (HSK 5 onwards), **write example sentences** or
  **add idioms**: they are text files in `build/`.
- **Code** something from the [ROADMAP](ROADMAP.md) or fix a bug.
- **Share it** and star the repository.

### Contributing code

![How a contribution is received: fork, branch, changes and tests, pull request, automatic tests, review at Globalaize, merge and publish](docs/how-to-contribute.svg)

Anyone can propose a change. Nobody outside pushes directly to this repository:
you work on your own copy (a *fork*) and send a *pull request*, which we review
at Globalaize.

1. **Fork** with GitHub's "Fork" button and **clone your copy**:

   ```
   git clone https://github.com/YOUR-USER/hanzi-por-piezas.git
   cd hanzi-por-piezas
   git remote add upstream https://github.com/mauroemartinez/hanzi-por-piezas.git
   ```

2. **Get the latest** and **create a branch** for your change:

   ```
   git pull upstream main
   git switch -c my-change
   ```

3. **Make your changes** and see them running with `python -I build/serve.py`,
   which serves the app at <http://localhost:8765>.
4. **Run the tests**; all of them must pass:

   ```
   node tests/data.mjs
   node build/check_frases.mjs
   node tests/e2e.mjs
   ```

5. **Push the branch and open the pull request** against `main`:

   ```
   git add -A
   git commit -m "What changes for people using the app"
   git push -u origin my-change
   ```

   GitHub shows you the button to open it. Explain what problem it solves.
6. **We review it at Globalaize.** Tests run automatically on GitHub. If needed we
   ask for changes (you add commits to the same branch); when it's good we accept
   it, merge it into `main`, and the site publishes itself.

For something big, open an issue first so we can talk it over. Commit messages,
code comments and interface text are in Spanish. Details are in
[CONTRIBUTING.md](CONTRIBUTING.md) (in Spanish).

## Technologies and why

![How Hanzi por piezas works: the app runs in the browser; GitHub Pages publishes it, Supabase stores the progress of signed-in users, Google is used to sign in and jsDelivr serves the recordings](docs/how-it-works.svg)

We choose the simplest thing that is enough: the less there is to install and
maintain, the easier it is to join and the longer the app lasts untouched. **This
table is kept up to date**: if a change adds, removes or replaces a technology,
it is updated here with its reason.

**The app (what runs in the browser)**

| Technology | What for | Why this one |
|---|---|---|
| <img src="https://cdn.simpleicons.org/html5" width="16" height="16" alt=""> <img src="https://cdn.simpleicons.org/css" width="16" height="16" alt=""> <img src="https://cdn.simpleicons.org/javascript" width="16" height="16" alt=""> HTML, CSS and JavaScript, no framework | The whole interface (`app/`) | No dependencies or build step: edit a file and reload. Loads fast on modest phones and anyone can read the code. |
| 💾 `localStorage` | Saving progress in the browser | Works without an account and offline; progress belongs to the person from minute one. |
| <img src="https://cdn.simpleicons.org/pwa" width="16" height="16" alt=""> Service worker and manifest (PWA) | Offline use and installing | Built into the browser, no libraries. Network first, so an old version never sticks. |
| ✍️ [Hanzi Writer](https://hanziwriter.org/) | Animating and practicing strokes | The reference for Chinese strokes on the web, MIT and lightweight. Bundled in `app/vendor/` so it works offline. |
| 🧠 FSRS-4.5 | Deciding when to review each card | The most accurate open spaced-repetition algorithm today. A few lines in `app.js`, no library. |
| 🔊 Web Speech API | Pronouncing words and sentences | Comes with the browser and the system's Mandarin voices; no servers, no cost. |
| 🎙️ <img src="https://cdn.simpleicons.org/jsdelivr" width="16" height="16" alt=""> [audio-cmn](https://github.com/hugolpz/audio-cmn) recordings | Hearing each syllable in its four tones (pinyin chart) and, with the "Grabada" voice, 7,446 words and characters | Real human voices, freely licensed, served from jsDelivr. Without a recording or internet, the device voice speaks. |
| <img src="https://cdn.simpleicons.org/googlefonts" width="16" height="16" alt=""> IBM Plex Sans and Mono, Barlow Condensed | Typefaces | The Globalaize brand fonts; open and readable on small screens. |

**Accounts and cloud**

| Technology | What for | Why this one |
|---|---|---|
| <img src="https://cdn.simpleicons.org/supabase" width="16" height="16" alt=""> <img src="https://cdn.simpleicons.org/postgresql" width="16" height="16" alt=""> [Supabase](https://supabase.com) (PostgreSQL, Auth, RLS) | Accounts, cloud progress and leaderboard | Real PostgreSQL with row-level rules: each account sees only its own data without writing a server. Generous free plan, exportable data. The app talks to its API directly, no library. |
| <img src="https://cdn.simpleicons.org/google" width="16" height="16" alt=""> Google Identity Services | "Continue with Google" button | The lowest-friction sign-in, and its window shows the app, not the Supabase address. If it doesn't load, the Supabase redirect is used. |
| <img src="https://cdn.simpleicons.org/supabase" width="16" height="16" alt=""> <img src="https://cdn.simpleicons.org/resend/000000/ffffff" width="16" height="16" alt=""> Supabase Edge Functions and [Resend](https://resend.com) | Welcome email (ready, not yet enabled) | Runs in the same project, no server of our own; Resend has a free plan and good delivery. |

**Publishing and development**

| Technology | What for | Why this one |
|---|---|---|
| <img src="https://cdn.simpleicons.org/githubpages/222222/ffffff" width="16" height="16" alt=""> GitHub Pages | Publishing the site | Free, serverless, and it publishes itself on every change to `main`. |
| <img src="https://cdn.simpleicons.org/githubactions" width="16" height="16" alt=""> GitHub Actions | Running the tests on every pull request | Built into the repository: nobody merges something that breaks the app. |
| <img src="https://cdn.simpleicons.org/nodedotjs" width="16" height="16" alt=""> Node 22 or newer | Tests and checks (`tests/`, `build/*.mjs`) | Has what we need built in (`fetch` and `WebSocket`): no `npm install`. |
| <img src="https://cdn.simpleicons.org/googlechrome" width="16" height="16" alt=""> Headless Chrome or Edge (DevTools protocol) | End-to-end tests (`tests/e2e.mjs`) | Uses the app like a person in a real browser, without adding Playwright or Puppeteer. |
| <img src="https://cdn.simpleicons.org/python" width="16" height="16" alt=""> Python 3 | Building the data, local server and Artifact version (`build/*.py`) | Great for processing the dictionaries once; standard library only (see [`requirements.txt`](requirements.txt)). |

## Third-party data and licenses

| Data | Source | License |
|---|---|---|
| Vocabulary, HSK levels and frequency | [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) | MIT |
| English definitions | [CC-CEDICT](https://cc-cedict.org/) | CC BY-SA 4.0 |
| Decomposition and etymology (`dictionary.txt`) | [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) | LGPL 3 or later |
| Strokes (`graphics.txt`) | Make Me a Hanzi, from the Arphic fonts | Arphic Public License |
| Stroke animation and practice | [Hanzi Writer](https://hanziwriter.org/) | MIT |
| Recordings per syllable and tone | [audio-cmn](https://github.com/hugolpz/audio-cmn), Chen Wang, Hugo Lopez and Nicolas Vion | CC BY-SA |
| Word recordings ("Grabada" voice) | [audio-cmn](https://github.com/hugolpz/audio-cmn), Yue Tan, Nicolas Vion and Hugo Lopez | CC BY-SA |
| Spaced repetition | [FSRS-4.5](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm) | — |

Full license texts are in [`LICENSES/`](LICENSES/).

### Project license

- **Code** (`app/*.js`, `app/*.css`, `app/index.html`, `build/*.py`, `tests/`):
  [AGPL 3.0 or later](LICENSE). You can use, modify and publish it, as long as
  your version is also free under the same license.
- **Spanish translations** (`build/es.json`, `build/es_etymology.json`):
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), like the
  CC-CEDICT definitions they partly derive from.
- **Third-party data** (strokes, dictionary, vocabulary): each keeps its original
  license, listed above. They are distributed alongside the code as separate
  works and are not under the AGPL.
