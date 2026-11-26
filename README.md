# MODERN GO ARENA

A complete, installable Go/Weiqi/Baduk application for play, learning, and school competition. Built with React + TypeScript + Vite, with a real rules engine, five AI levels, online rooms, an Interactive Flat Panel (IFP) mode, training academy, puzzles, offline PWA support, and documentation in Indonesian and English.

> **Not a mockup.** Every button has real behavior; every move is validated by the same authoritative engine used by the UI, AI and network server.

---

## Features

### Play
- **vs Computer** — five genuinely different local AI levels (from near-random beginner to 3‑ply expert), optional GTP engine bridge (e.g. KataGo) with automatic fallback, handicap stones, and move analysis.
- **vs Human (local)** — two players on one device, with clocks, captures, scoring and SGF export.
- **vs Human (online)** — room codes (6 chars, unambiguous alphabet), automatic reconnection tokens, safe-phrase chat, rematch, and server-side move validation.
- **IFP Classroom / Tournament** — dedicated fullscreen landscape mode with a very large board, 72px+ touch targets, turn lock and teacher hint controls, no hover-only interactions, and multi-touch guards.

### Learn
- **Training Academy** — 11 interactive 9×9 lessons (board, liberties, captures, atari, ko, eye, territory, komi, endgame, joseki, strategy) with live board demonstrations and XP rewards.
- **Puzzle Challenge** — 6 puzzles (capture, life-and-death, strategy) with hints, explanations and XP.
- **Hints & analysis** — ranked candidate moves with reasons, last-move quality classification, and full-game review with grade and recommendation.
- **Smart overlays** — liberty markers, territory map, group highlight.

### Compete & progress
- XP, levels, ELO, badges, daily challenges, win/loss statistics.
- Local, class, school and online leaderboard views with privacy opt-out (leaderboard can be disabled in Settings).
- Achievements for first move, first win, handicap play, 9/13/19 boards, puzzle/lesson completion, perfect review, and streaks.

### Rules & data
- Boards: 9×9, 13×13, 19×19.
- Japanese (territory) and Chinese (area) scoring; simple ko, positional superko and situational superko; suicide rule toggle; komi and handicap; Fischer increment, byo-yomi and unlimited clocks.
- SGF import/export/share; PNG screenshot export; autosave to IndexedDB with `localStorage` fallback and resume.
- Indonesian/English interface, dark/light/wood themes, classic/glass/flat stones, optional WebAudio sound and animations.
- Installable PWA with hand-written Service Worker for offline play.

---

## Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. `npm run dev` starts both the Vite web server and the WebSocket room server (port 8787).

To build and serve a production bundle:

```bash
npm run build
npm run preview
```

For online play, also start the room server:

```bash
npm run start:server
```

---

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite + WebSocket server together (development) |
| `npm run dev:web` | Web only |
| `npm run dev:server` | WebSocket room server only (watch mode) |
| `npm run build` | TypeScript strict check + production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Vitest unit tests (engine + AI) |
| `npm run test:e2e` | Playwright browser smoke tests |
| `npm run start:server` | Run the room server without watch |
| `npm run typecheck` | TypeScript check only |

---

## Documentation

| Document | Contents |
| --- | --- |
| [Technical plan](TECHNICAL-PLAN.md) | Architecture decisions and phase plan |
| [Windows installation](docs/install-windows.md) | Node setup, install, first run, troubleshooting |
| [Running guide](docs/running.md) | Day-to-day usage, all modes, settings |
| [Deployment guide](docs/deployment.md) | Static hosting, PWA, WebSocket server, reverse proxy |
| [Architecture](docs/architecture.md) | Module layout, data flow, state, networking |
| [Game engine](docs/game-engine.md) | Rules implementation, scoring, SGF, engine API |
| [IFP guide](docs/ifp-guide.md) | Classroom/tournament setup and teaching workflow |

---

## Project structure

```
src/
  engine/       # Pure rules engine (board, rules, scoring, handicap, SGF)
  ai/           # Evaluation, search, levels, hints, analysis, GTP adapter
  store/        # Zustand store, persistence snapshot helpers
  services/     # IndexedDB, audio, online client, export/share
  components/   # SVG Board, shell/navigation, shared UI
  screens/      # Home, Setup, Game, Training, Puzzles, History, Leaderboard, Settings, IFP
  data/         # Lessons, puzzles, achievements
  i18n/         # Indonesian and English dictionaries
server/         # Node WebSocket room server
e2e/            # Playwright smoke tests
docs/           # User and operator documentation
public/         # Manifest, icon, service worker
```

---

## Verification status

- `npm test` — 11 unit tests passing (7 rules/SGF + 4 AI).
- `npm run build` — passes with TypeScript strict.
- `npm run test:e2e` — 3 Playwright smoke tests passing.
- Manual browser verification: local play, scoring, AI, hints, training, IFP, online room create/join, move sync, turn enforcement, chat, reconnect health endpoint.

---

## License / attribution

This project is provided as-is for school and personal use. It implements the rules of Go independently; no third-party rule engine is required. Optional GTP engines (e.g. KataGo) must be obtained and licensed separately.
