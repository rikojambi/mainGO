import { emptyPoints, getGroup, neighbors, other, xy } from '../engine/board';
import { emptyContext, tryMove } from '../engine/rules';
import type { Color, Game, RuleConfig } from '../engine';

export interface MoveCandidate {
  index: number;
  score: number;
  reason: string;
  captures: number;
}

const SIGN: Record<Color, number> = { 1: 1, 2: -1 };

export function libertyUrgency(board: Int8Array, size: number, color: Color): number {
  const seen = new Uint8Array(board.length);
  let urgency = 0;
  for (let i = 0; i < board.length; i++) {
    if (board[i] !== color || seen[i]) continue;
    const g = getGroup(board, size, i);
    for (const p of g.stones) seen[p] = 1;
    if (g.liberties.length === 1) urgency -= 2.6 * Math.min(3, g.stones.length);
    else if (g.liberties.length === 2) urgency -= 0.6 * Math.min(4, g.stones.length);
    else urgency += 0.08 * g.stones.length + Math.min(1, g.liberties.length * 0.04);
  }
  return urgency;
}

export function influence(board: Int8Array, size: number): Float32Array {
  const field = new Float32Array(board.length);
  for (let i = 0; i < board.length; i++) {
    if (board[i] === 0) continue;
    const { x, y } = xy(size, i);
    const sign = board[i] === 1 ? 1 : -1;
    const radius = Math.max(3, Math.floor(size / 3));
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 > radius * radius) continue;
        field[ny * size + nx] += sign * Math.exp(-d2 / (radius * 0.75));
      }
    }
  }
  return field;
}

export function evaluateBoard(board: Int8Array, config: RuleConfig, color: Color): number {
  const size = config.size;
  const field = influence(board, size);
  let territory = 0;
  for (let i = 0; i < field.length; i++) {
    if (board[i] !== 0) continue;
    const v = field[i];
    if (Math.abs(v) > 0.45) territory += Math.sign(v) * Math.min(2.5, Math.abs(v));
  }
  let blackStones = 0;
  let whiteStones = 0;
  for (let i = 0; i < board.length; i++) {
    if (board[i] === 1) blackStones++;
    else if (board[i] === 2) whiteStones++;
  }
  const liberties = libertyUrgency(board, size, 1) - libertyUrgency(board, size, 2);
  const stoneDiff = (blackStones - whiteStones) * 0.05;
  return (territory + liberties + stoneDiff) * SIGN[color];
}

function distanceToEdge(size: number, index: number): number {
  const { x, y } = xy(size, index);
  return Math.min(x, y, size - 1 - x, size - 1 - y);
}

function describe(index: number, size: number, board: Int8Array, color: Color, captures: number, saved: boolean): string {
  if (captures > 0) return `Menangkap ${captures} batu dan meraih liberty penting.`;
  if (saved) return 'Menyelamatkan kelompok yang hampir kehabisan liberty.';
  const d = distanceToEdge(size, index);
  if (d >= Math.floor(size / 2) - 1) return 'Mengambil titik pusat untuk memperluas pengaruh.';
  if (d <= 1) return 'Mengamankan sudut/pinggir sebagai wilayah dasar.';
  const friendly = neighbors(size, index).filter((n) => board[n] === color).length;
  if (friendly >= 2) return 'Menghubungkan batu agar kelompok lebih kuat.';
  if (friendly === 1) return 'Memperluas jaringan batu yang sudah ada.';
  return 'Menempatkan batu di area kosong untuk membangun pengaruh.';
}

function coarseScore(board: Int8Array, config: RuleConfig, index: number, color: Color, emptyCount: number): number {
  const size = config.size;
  const nbs = neighbors(size, index);
  let s = 0;
  for (const n of nbs) {
    if (board[n] === other(color)) {
      const g = getGroup(board, size, n);
      if (g.liberties.length <= 2) s += 12 / g.liberties.length;
    } else if (board[n] === color) {
      const g = getGroup(board, size, n);
      if (g.liberties.length <= 2) s += 6 / g.liberties.length;
    }
  }
  const d = distanceToEdge(size, index);
  s += (size - d) * (emptyCount > size * size * 0.55 ? 0.5 : 0.1);
  return s;
}

/**
 * Rank legal moves for a raw board position. `allowed` can be supplied by a
 * Game to enforce ko; search uses it without ko for speed.
 */
export function rankBoardMoves(
  board: Int8Array,
  config: RuleConfig,
  color: Color,
  limit = 8,
  allowed?: Set<number>,
): MoveCandidate[] {
  const size = config.size;
  const legal = allowed ? [...allowed] : emptyPoints(board);
  if (legal.length === 0) return [];
  const emptyCount = emptyPoints(board).length;
  const coarse = legal
    .map((i) => ({ index: i, s: coarseScore(board, config, i, color, emptyCount) + Math.random() * 0.25 }))
    .sort((a, b) => b.s - a.s);
  const pool = coarse.slice(0, Math.min(legal.length, Math.max(16, limit * 3))).map((c) => c.index);
  const before = evaluateBoard(board, config, color);
  const results: MoveCandidate[] = [];

  for (const index of pool) {
    const r = tryMove(board, config, color, index, emptyContext());
    if (!r.ok || !r.board) continue;
    const captured = r.captured?.length ?? 0;
    const saved = neighbors(size, index).some(
      (n) => board[n] === color && getGroup(board, size, n).liberties.length <= 2,
    );
    const after = evaluateBoard(r.board, config, color);
    const score = after - before + captured * 1.8 + (saved ? 0.7 : 0) + coarseScore(board, config, index, color, emptyCount) * 0.12;
    results.push({ index, score, reason: describe(index, size, board, color, captured, saved), captures: captured });
  }
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}

export function rankMoves(game: Game, color: Color, limit = 8): MoveCandidate[] {
  return rankBoardMoves(game.board(), game.config, color, limit, new Set(game.legalMoves(color)));
}

export interface Analysis {
  quality: 'excellent' | 'good' | 'inaccurate' | 'mistake';
  score: number;
  best?: MoveCandidate;
  explanation: string;
}

export function analyzeMove(game: Game, index: number, color: Color): Analysis {
  const ranked = rankMoves(game, color, 3);
  const played = ranked.find((m) => m.index === index);
  const best = ranked[0];
  if (!best) return { quality: 'good', score: 0, explanation: 'Tidak ada alternatif yang jelas pada posisi ini.' };
  if (played && played.index === best.index) {
    return { quality: 'excellent', score: 100, best, explanation: `Langkah terbaik: ${best.reason}` };
  }
  const diff = best.score - (played?.score ?? best.score - 3);
  if (diff < 0.7) return { quality: 'good', score: 85, best, explanation: `Langkah solid. Alternatif: ${best.reason}` };
  if (diff < 2.2) return { quality: 'inaccurate', score: 60, best, explanation: `Langkah kurang optimal. ${best.reason}` };
  return { quality: 'mistake', score: 35, best, explanation: `Langkah melemahkan posisi. ${best.reason}` };
}
