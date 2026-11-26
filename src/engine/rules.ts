import { boardHash, cloneBoard, getGroup, neighbors, other } from './board';
import type { Color, MoveResult, RuleConfig } from './types';

export interface MoveContext {
  /** Hashes of all positions forbidden by the selected ko rule. */
  forbidden: Set<string>;
  /** Hash of the position including side-to-move (for situational superko). */
  forbiddenSituational: Set<string>;
  nextPlayer: Color;
}

export function emptyContext(): MoveContext {
  return { forbidden: new Set(), forbiddenSituational: new Set(), nextPlayer: 2 };
}

/**
 * Single source of truth for legal placement. Never mutate the input board.
 */
export function tryMove(
  board: Int8Array,
  config: RuleConfig,
  color: Color,
  index: number,
  context: MoveContext = emptyContext(),
): MoveResult {
  const size = config.size;
  if (!Number.isInteger(index) || index < 0 || index >= board.length) return { ok: false, reason: 'invalid' };
  if (board[index] !== 0) return { ok: false, reason: 'occupied' };

  const next = cloneBoard(board);
  next[index] = color;
  const opponent = other(color);
  const captured: number[] = [];
  const removed = new Uint8Array(board.length);

  for (const n of neighbors(size, index)) {
    if (next[n] !== opponent || removed[n]) continue;
    const g = getGroup(next, size, n);
    if (g.liberties.length === 0) {
      for (const p of g.stones) {
        next[p] = 0;
        removed[p] = 1;
        captured.push(p);
      }
    }
  }

  const own = getGroup(next, size, index);
  if (own.liberties.length === 0) {
    if (!config.suicideAllowed) return { ok: false, reason: 'suicide' };
    for (const p of own.stones) next[p] = 0;
  }

  if (context.forbidden.has(boardHash(next))) {
    return { ok: false, reason: 'ko' };
  }
  if (config.koRule === 'situational' && context.forbiddenSituational.has(`${boardHash(next)}:${context.nextPlayer}`)) {
    return { ok: false, reason: 'ko' };
  }

  return { ok: true, board: next, captured };
}

/** Simple ko only forbids recreating the position from two plies ago. */
export function simpleKoHash(board: Int8Array): string {
  return boardHash(board);
}
