# Game engine

The engine lives in `src/engine/` and has no dependency on React, the DOM, or the network. It is used by the UI, the AI and the WebSocket server.

## Board representation

- `Int8Array` of length `size * size`, row-major. `0` empty, `1` black, `2` white.
- Sizes: 9, 13, 19.
- `index = y * size + x`; `xy(size, index)` and `idx(size, x, y)` convert coordinates.
- Coordinates in the UI: column letter `A`… skipping `I` is **not** applied here (labels are `A`…`S` for 19×19); row number counts down from `size` to `1`.

## Rules (`rules.ts`)

`tryMove(board, config, color, index, context)` returns:

```ts
{ ok: true, board: Int8Array, captured: number[] }
| { ok: false, reason: 'occupied' | 'suicide' | 'ko' | 'finished' | 'invalid' }
```

Step by step:

1. Reject occupied points.
2. Place the stone conceptually, then remove opposing groups with zero liberties (capture).
3. Reject suicide if the played group itself has zero liberties and no capture occurred, unless `suicideAllowed` is true.
4. Reject ko/superko by hashing the resulting board and checking `context.forbidden` / `context.forbiddenSituational`.

### Ko variants

| `koRule` | Forbidden positions |
| --- | --- |
| `simple` | The position two plies ago (immediate recapture) |
| `positional` | Every previously seen board position |
| `situational` | Every previously seen `(position, player-to-move)` pair |

`Game.koContext()` builds this from `initialBoard` plus all active move boards.

## `Game` class

Key members:

- `config`, `initialBoard`, `moves: MoveRecord[]`, `cursor`, `captures`, `passes`, `finished`, `result`, `handicapStones`.
- `currentPlayer` — derived from `cursor` and handicap (White moves first when handicap stones are placed).
- `board()` — clone of initial board at cursor 0, otherwise clone of the move at `cursor - 1`.
- `play(index | null)` — validates, applies capture/suicide/ko rules, appends a `MoveRecord` with board snapshot, updates captures and passes; two passes call `finish()`.
- `pass()` — shorthand for `play(null)`.
- `resign(color)` — sets `finished` and a result with the opponent as winner and margin `999`.
- `finish(dead?)` — scores with `scoreBoard()` using explicit dead stones or `guessDeadStones()`.
- `undo() / redo() / goto(n)` — move history cursor; `recompute()` rebuilds captures, passes and clears `finished`/`result`.
- `legalMoves(color?)` — empty points where `tryMove` succeeds.
- `isLegal(index, color?)` / `checkMove(...)` — public rule check used by AI and UI hints.
- `snapshot()` / `static fromSnapshot()` — serializable state including typed arrays.
- `coord(index)`, `groupAt(index)`, `libertyMap()`, `neighborsOf(index)`, `at(x, y)` — helpers.

`MoveRecord` contains `n`, `type` (`move` | `pass`), `color`, `index?`, `x?`, `y?`, `captured`, and the full board after the move.

## Scoring (`scoring.ts`)

- **Japanese (territory)**: empty regions bounded only by one color count as that color's territory; captures are subtracted from the opponent's territory count; komi added to White.
- **Chinese (area)**: stones plus surrounded empty points count as area; komi added to White.
- `guessDeadStones(board, config)` heuristic marks loosely connected stones in opponent-dominated territory as dead for quick finishing; the UI always lets players override with manual dead-stone marking.
- `ScoreResult`: `winner` (`1`, `2`, or `null` for jigo), `margin`, `black`, `white`, `blackTerritory`, `whiteTerritory`, `blackCaptures`, `whiteCaptures`, `komi`, `territoryMap: Int8Array`.
- Handicap compensation: `effectiveKomi(ruleset, handicap, komi)` reduces komi for handicap games (1 point per handicap stone in Japanese rules), as implemented in `handicap.ts`.

## Handicap

`handicapPoints(size, handicap)` returns star-point indices for 2–9 stones using the standard placement table (corners first, then edges, then center for 9). These stones are placed in `initialBoard` and counted as Black's first move, so White starts.

## SGF (`sgf.ts`)

- Parser handles `(...)`, `;`, property identifiers including two-letter names (`SZ`, `KM`, `HA`, `RU`, `AB`, `AW`, `PB`, `PW`, `EV`, `RE`) and root properties in the first node after `;`.
- Moves: `B[xy]` / `W[xy]` where `xy` are lowercase column/row letters (SGF convention starting at `a`); passes are `B[]` / `W[]` or `tt`.
- `parseSgf(text)` returns `{ game, meta }`; `toSgf(snapshot, meta)` serializes the full game.
- Invalid SGF throws an `Error`; the UI catches it and shows an error state.

## Persistence snapshot

Typed arrays cannot be JSON-serialized directly. `src/store/snapshot.ts` converts `initialBoard`, `board`, each move's `board`, and `result.territoryMap` to/from plain arrays. `Game.fromSnapshot()` rebuilds the typed arrays.

## Engine tests

`src/engine/game.test.ts` covers:

1. Liberty capture (single stone).
2. Suicide rejection.
3. Simple ko recapture rejection.
4. Positional superko rejection.
5. Double pass ends game and scores.
6. handicap komi / White-first turn.
7. SGF round-trip including root properties and passes.

`src/ai/engine.test.ts` adds AI legality on every level, capture preference at higher levels, hint ranking with explanations, and superko config propagation.

## API example

```ts
import { Game, type RuleConfig } from './engine';

const config: RuleConfig = {
  size: 9, ruleset: 'japanese', komi: 6.5, handicap: 0,
  suicideAllowed: false, koRule: 'simple', scoring: 'territory',
};
const game = new Game(config);
console.log(game.isLegal(20));        // { ok: true, ... }
game.play(20);                        // Black at C7 (index 20)
game.pass();                          // White passes
console.log(game.legalMoves().length);
const result = game.finish();         // score the board
console.log(result.winner, result.margin);
```
