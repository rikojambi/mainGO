# Architecture

## Overview

```
Browser (React SPA + PWA)
 ├─ UI: screens/ + components/ (SVG Board)
 ├─ State: Zustand store (single live Game instance)
 ├─ Services: IndexedDB, WebAudio, OnlineClient, export/share
 ├─ Logic: pure engine/ + ai/
 └─ Service Worker (offline shell)
              │ WebSocket /ws
Node room server (server/index.ts)
 └─ Its own authoritative Game per room; validates every move
```

The **engine is the single source of truth**. The UI never mutates board arrays directly; AI move selection and network messages are converted into `Game.play()` / `Game.pass()` calls on either the local store's `Game` or the server's `Game`.

## Module layout

| Path | Responsibility |
| --- | --- |
| `src/engine/types.ts` | `Color`, `BoardSize`, `RuleConfig`, `MoveRecord`, `GameSnapshot`, `ScoreResult` |
| `src/engine/board.ts` | `Int8Array` board helpers, coordinates, groups, liberties, hashing |
| `src/engine/rules.ts` | `tryMove` — occupancy, capture, suicide, ko/superko validation |
| `src/engine/scoring.ts` | Area/territory scoring, dead-stone heuristic |
| `src/engine/handicap.ts` | Standard handicap star points, effective komi |
| `src/engine/sgf.ts` | SGF parse/serialize |
| `src/engine/game.ts` | `Game` class: history, cursor, captures, timers state, finish/resign |
| `src/ai/evaluate.ts` | Position evaluation, candidate ranking, move analysis |
| `src/ai/engine.ts` | Five difficulty profiles, search, hints, game review |
| `src/ai/gtp.ts` | Optional GTP bridge with local fallback |
| `src/store/useGameStore.ts` | Zustand state and all user-facing actions |
| `src/store/model.ts` | Setup/settings/profile defaults and snapshot types |
| `src/store/snapshot.ts` | Typed-array ↔ JSON serialization for persistence |
| `src/services/storage.ts` | IndexedDB wrapper with `localStorage` fallback |
| `src/services/online.ts` | WebSocket client, reconnect queue, safe chat phrases |
| `src/services/sound.ts` | WebAudio synthesized sounds (no binary assets) |
| `src/services/share.ts` | SGF/PNG download and Web Share API |
| `src/components/Board.tsx` | SVG board, stones, overlays, pointer input guard |
| `src/components/Shell.tsx` | Header, navigation, toast, page helpers |
| `src/screens/*` | Home, Setup, Game, IFP, Training, Puzzles, History, Leaderboard, Settings |
| `src/i18n/index.ts` | Indonesian/English dictionary and `translate()` |
| `src/data/*` | Static lesson/puzzle/achievement definitions (real content, not fake stats) |
| `server/index.ts` | WebSocket room server, clock ticking, validation, protocol |
| `public/sw.js` | Hand-written Service Worker |
| `e2e/smoke.spec.ts` | Playwright smoke tests |

## Data flow

### Local move

```
Board pointer → store.place(index)
  → game.isLegal(index) (ko/suicide/occupied)
  → game.play(index) → moved board, captures, passes
  → syncFromGame() copies engine state into React state
  → persist() writes snapshot to IndexedDB
  → if computer mode, scheduleAi() picks next move and repeats
```

### Online move

```
Board pointer → store.place(index)
  → role check (turn) → OnlineClient.move(index)
  → server validates with its own Game (isLegal + currentPlayer + bounds)
  → server broadcasts canonical state
  → each client rebuilds a Game from server move list (handleRemote)
  → syncFromGame() updates UI
```

Server-side validation means a tampered client cannot place illegal stones or move out of turn.

## State model

`useGameStore` holds:

- `screen` — active screen; `game` route renders `Game` or `IFPGame` depending on setup mode.
- `setup` — mode, size, rules, komi, handicap, time control, names, AI level, GTP URL, room code.
- `settings` — language, theme, stone style, sound, animation, coordinates, hint count, privacy flags.
- `profile` — XP, level, ELO, W/L/D, badges, daily challenge progress.
- Live view of the engine: `board`, `moves`, `cursor`, `currentPlayer`, `captures`, `passes`, `finished`, `result`, `lastMove`.
- Derived UI state: `hints`, `analysis`, `review`, `overlays`, `clock`, `aiThinking`, `turnLocked`, `toast`, `loading`, `error`.
- Networking: `online` state and `onlineClient`.
- `savedGames` — list from IndexedDB.

Persistence keys: `settings`, `profile`, `last` (autosave), `game:<id>` (manual saves), `xp:progress`.

## AI design

Evaluation combines liberty/atari urgency, captures, connection, influence and edge/corner shape. Five levels differ by randomness, candidate width and search depth:

| Level | Behavior |
| --- | --- |
| 1 | Random legal move with high pass/near-pass chance; leaves easy captures |
| 2 | Greedy 1-ply with capture/atari priority |
| 3 | Full 1-ply evaluation + shape/territory contest |
| 4 | 2-ply opponent-response search with candidate pruning |
| 5 | 3-ply search and strict candidate ordering; optional GTP engine |

Hints and analysis reuse the same ranking function, so what the app recommends matches how the AI plays.

## Networking protocol

Client → server: `create`, `join`, `move`, `chat`, `resign`, `rematch`, `reconnect`.
Server → client: `room`, `state`, `error`, `chat`, `notice`, `result`.

- Room codes: 6 chars from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, generated server-side.
- Reconnect token: random 24-hex string stored in `sessionStorage`, sent with `reconnect`.
- Chat: allow-list of 10 short phrases; server rejects anything else.
- Clocks: server ticks every 2 seconds and applies Fischer increments; clients display clocks received in `state`.
- Results: server sends `result` on double-pass finish or resign; clients update local ELO/XP.

## IFP path

When `setup.mode` starts with `ifp`, the Game screen returns `<IFPGame />`: a fixed fullscreen layout with a maximized board, large 72px buttons, explicit turn indicator, fullscreen API, and (in Classroom) turn lock plus teacher hint control. Pointer events are coalesced and repeated taps on the same point within 400ms are ignored to prevent multi-touch double placement.

## Quality gates

- `npm run typecheck` / `npm run build` — strict TypeScript.
- `npm test` — engine rule tests and AI behavior tests.
- `npm run test:e2e` — browser smoke for local game, training and IFP.
- Manual verification of online room, scoring and PWA flows (see README).
