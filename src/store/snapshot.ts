import type { GameSnapshot, ScoreResult } from '../engine';
import type { SerializedSnapshot } from './model';

export function serializeSnapshot(s: GameSnapshot): SerializedSnapshot {
  return {
    ...s,
    initialBoard: Array.from(s.initialBoard),
    board: Array.from(s.board),
    moves: s.moves.map((m) => ({ ...m, board: Array.from(m.board) })),
    result: s.result ? { ...s.result, territoryMap: Array.from(s.result.territoryMap) } : undefined,
  };
}

export function deserializeSnapshot(s: SerializedSnapshot): GameSnapshot {
  return {
    ...s,
    initialBoard: Int8Array.from(s.initialBoard),
    board: Int8Array.from(s.board),
    moves: s.moves.map((m) => ({ ...m, board: Int8Array.from(m.board) })),
    result: s.result ? { ...s.result, territoryMap: Int8Array.from((s.result as Omit<ScoreResult, 'territoryMap'> & { territoryMap: number[] }).territoryMap) } : undefined,
  };
}

export const deserializeSnapshotSafe = deserializeSnapshot;
