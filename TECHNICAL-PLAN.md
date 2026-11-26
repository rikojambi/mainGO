# MODERN GO ARENA — Technical Plan & Architecture

## 1. Technology stack
- React 18 + TypeScript (strict), Vite 6, Tailwind CSS 3
- Zustand for application state; pure TypeScript game engine (no UI deps)
- SVG board renderer (crisp on IFP/4K, easy screenshot export)
- IndexedDB (with localStorage fallback) for games/settings/profile
- Hand-written Service Worker + manifest for installable offline-capable PWA
- Node.js + `ws` WebSocket server for room-based online multiplayer (server validates every move with the same engine)
- AI: deterministic local heuristic engine with 5 genuinely different strengths; optional GTP bridge adapter (KataGo) via WebSocket/HTTP with automatic fallback
- Vitest (engine/AI/store unit tests) + Playwright (E2E smoke)
- WebAudio-generated stone sounds (zero binary assets)

## 2. Module layout
```
src/
  engine/        # rules, board, scoring, ko, SGF, handicap, GTP adapter
    types.ts board.ts rules.ts scoring.ts sgf.ts handicap.ts index.ts
  ai/            # evaluation, search, difficulty profiles, hints, analysis, gtp.ts
  store/         # zustand game store, persistence, profile/achievements
  services/      # indexeddb, sound, online client, share/export
  components/    # Board, panels, controls, common UI
  screens/       # Home, Setup, Game, Training, Puzzles, History, Leaderboard, Settings
  data/          # training lessons, puzzles, achievements, safe chat phrases
  i18n/          # id/en dictionaries
server/          # websocket room server
docs/            # installation, running, deployment, architecture, engine, IFP
```

## 3. Engine design (source of truth)
- Board: `Int8Array` (0 empty, 1 black, 2 white), size 9/13/19.
- Group detection via iterative flood fill; liberty counting per group.
- `play(board, color, point)` returns `{ok, reason, board, captured}`; rejects occupied, suicide (unless rules allow), ko (simple) and superko (positional/situational per rules).
- Two consecutive passes end the game; resign ends the game.
- Scoring: Chinese area scoring and Japanese territory scoring with a dead-stone marking phase; komi and handicap applied in result computation.
- SGF parser/serializer for SZ, KM, HA, RU, AB, AW, B, W, pass (tt/empty).
- Every move from UI, AI and network goes through this engine; the online server re-validates against its own board state.

## 4. AI design
- `evaluate(board, color)` combines liberty/atari urgency, captures, connection, influence/territory, edge/corner patterns.
- Level 1: random legal move, high pass/near-pass chance, teaches by leaving easy captures.
- Level 2: 1-ply greedy with capture/atari priority, shallow influence.
- Level 3: 1-ply full evaluation + pattern shapes + contest for territory.
- Level 4: 2-ply opponent-response search with candidate pruning.
- Level 5: 3-ply search + stricter candidate ordering; optionally replaced by GTP engine (KataGo) when configured.
- Handicap stones via standard star-point table; AI receives appropriate compensation.
- Hints reuse `rankMoves` with top-N and textual reasons; analysis classifies player moves vs engine recommendation.

## 5. State/persistence
- Zustand store holds mode, setup config, live game, history cursor, timers, UI overlays, profile stats, achievements.
- Every move autosaves a snapshot (including board and clock) to IndexedDB; on boot the last unfinished game can be recovered.
- Profile: XP, level, ELO, win/loss, daily challenge progress, badges. Leaderboard can be disabled in settings.

## 6. Online protocol
- Client sends `{type:'create'|'join'|'move'|'pass'|'chat'|'resign'|'rematch'|'reconnect'}`.
- Server replies with `room`, `state`, `error`, `chat`, `result`. Room codes are 6 chars (ambiguous chars removed), validated server-side.
- Server keeps room state authoritative; reconnect via random token stored in sessionStorage; chat limited to a fixed safe phrase list.
- Match result updates local ELO/XP after validation.

## 7. IFP specifics
- Dedicated route/mode with 16:9 landscape layout, very large board, 64px+ touch targets, no hover-only affordances, fullscreen API, turn lock/teacher hint controls, dual-side player labels, visible turn indicator, grounded controls outside board area. Multi-touch guard (pointer event coalescing + lock).

## 8. Phases
1. Project scaffolding, UI shell, engine, local multiplayer, rule tests.
2. AI levels, hints, analysis.
3. Online multiplayer server/client with reconnect.
4. Training, puzzles, achievements, leaderboard.
5. IFP, PWA/offline, performance, tests, documentation.

## 9. Quality gates
- `npm test` (Vitest) must pass for engine/AI.
- `npm run build` must pass with TS strict.
- `npm run dev` starts Vite + WebSocket server.
- No decorative-only buttons: each action has real behavior; error/loading/empty states provided.
