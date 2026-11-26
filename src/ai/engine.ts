import { emptyPoints, other } from '../engine/board';
import { emptyContext, tryMove } from '../engine/rules';
import { Game } from '../engine';
import type { Color, RuleConfig } from '../engine';
import { analyzeMove, evaluateBoard, rankBoardMoves, rankMoves, type MoveCandidate, type Analysis } from './evaluate';

export type AiLevel = 1 | 2 | 3 | 4 | 5;

export const AI_LABELS: Record<AiLevel, { id: string; name: string; description: string }> = {
  1: { id: 'beginner', name: 'Level 1 — Beginner', description: 'AI sangat pemula, sering memberi kesempatan, cocok belajar aturan.' },
  2: { id: 'easy', name: 'Level 2 — Easy', description: 'Mulai menangkap batu dan menjaga wilayah sederhana.' },
  3: { id: 'normal', name: 'Level 3 — Normal', description: 'Membaca atari, koneksi, dan keseimbangan wilayah.' },
  4: { id: 'hard', name: 'Level 4 — Hard', description: 'Mencari balasan lawan dua langkah ke depan.' },
  5: { id: 'expert', name: 'Level 5 — Expert', description: 'Pencarian tiga langkah + dukungan engine GTP bila tersedia.' },
};

function apply(board: Int8Array, config: RuleConfig, color: Color, index: number): Int8Array | null {
  const r = tryMove(board, config, color, index, emptyContext());
  return r.ok ? r.board ?? null : null;
}

function twoPly(board: Int8Array, config: RuleConfig, color: Color, depth: 3 | 4 | 5): number | null {
  const width = depth === 4 ? 10 : 8;
  const candidates = rankBoardMoves(board, config, color, width);
  if (!candidates.length) return null;
  let best: number | null = null;
  let bestScore = -Infinity;

  for (const m of candidates) {
    const after = apply(board, config, color, m.index);
    if (!after) continue;
    const opp = other(color);
    const replies = rankBoardMoves(after, config, opp, depth === 4 ? 5 : 6);
    let score = evaluateBoard(after, config, color) + m.score * 0.25;
    if (replies.length) {
      let worst = Infinity;
      for (const reply of replies) {
        const replyBoard = apply(after, config, opp, reply.index);
        if (!replyBoard) continue;
        let value = evaluateBoard(replyBoard, config, color);
        if (depth === 5) {
          const ourReplies = rankBoardMoves(replyBoard, config, color, 4);
          let bestReply = value;
          for (const r of ourReplies) {
            const rb = apply(replyBoard, config, color, r.index);
            if (rb) bestReply = Math.max(bestReply, evaluateBoard(rb, config, color));
          }
          value += (bestReply - value) * 0.3;
        }
        worst = Math.min(worst, value);
      }
      if (worst !== Infinity) score = worst + m.score * (depth === 5 ? 0.12 : 0.2);
    }
    if (score > bestScore) {
      bestScore = score;
      best = m.index;
    }
  }
  return best;
}

/** Choose a legal move. Difficulty differences are real: randomness, search
 * depth and candidate width all change with the level. */
export function chooseMove(game: Game, level: AiLevel, color: Color = game.currentPlayer): number | null {
  if (game.finished) return null;
  const board = game.board();
  const legal = game.legalMoves(color);
  if (legal.length === 0) return null;
  const empties = emptyPoints(board).length;

  if (level === 1) {
    // Deliberately weak: frequent random moves and early passes.
    if (empties > board.length * 0.4 && Math.random() < 0.12) return null;
    const near = legal.filter((p) => game.neighborsOf(p).some((n) => board[n] !== 0));
    const pool = near.length > 0 && Math.random() < 0.7 ? near : legal;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const noise = level === 2 ? 0.85 : level === 3 ? 0.18 : 0;
  const limit = level === 2 ? 6 : level === 3 ? 10 : 12;
  const ranked = rankMoves(game, color, limit);
  if (!ranked.length) return legal[0];
  if (level === 2 || level === 3) {
    const scored = ranked.map((m) => ({ ...m, score: m.score + (Math.random() - 0.5) * noise * 2 }));
    scored.sort((a, b) => b.score - a.score);
    return scored[0].index;
  }
  return twoPly(board, game.config, color, level === 4 ? 4 : 5) ?? ranked[0].index;
}

export function hints(game: Game, count: number): MoveCandidate[] {
  return rankMoves(game, game.currentPlayer, Math.max(1, Math.min(5, count)));
}

export type MoveAnalysis = Analysis;

export function reviewGame(game: Game, color: Color = 1) {
  const analyses: Array<{ n: number; color: Color; quality: string; explanation: string }> = [];
  // Review on a replay basis: build a temporary game up to each move.
  const replay = new Game(game.config);
  replay.initialBoard = new Int8Array(game.initialBoard);
  replay.handicapStones = [...game.handicapStones];
  let mistakes = 0;
  for (const m of game.moves) {
    if (m.type === 'move' && m.color === color) {
      const analysis = analyzeMove(replay, m.index!, m.color);
      analyses.push({ n: m.n, color: m.color, quality: analysis.quality, explanation: analysis.explanation });
      if (analysis.quality === 'mistake' || analysis.quality === 'inaccurate') mistakes++;
    }
    replay.play(m.type === 'pass' ? null : m.index!);
  }
  const avg = analyses.length ? analyses.reduce((s, a) => s + ({ excellent: 100, good: 85, inaccurate: 60, mistake: 35 }[a.quality] ?? 70), 0) / analyses.length : 0;
  return {
    analyses,
    mistakes,
    averageScore: Math.round(avg),
    grade: avg >= 90 ? 'S' : avg >= 80 ? 'A' : avg >= 65 ? 'B' : avg >= 50 ? 'C' : 'D',
    recommendation: mistakes > 3 ? 'puzzle-capture' : mistakes > 0 ? 'training-territory' : 'training-opening',
  };
}

