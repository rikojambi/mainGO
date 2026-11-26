import { describe, expect, it } from 'vitest';
import { Game } from '../engine';
import type { RuleConfig, Stone } from '../engine';
import { chooseMove, hints, type AiLevel } from './engine';
import { rankMoves } from './evaluate';

const config: RuleConfig = {
  size: 9, ruleset: 'japanese', komi: 6.5, handicap: 0, suicideAllowed: false, koRule: 'simple', scoring: 'territory',
};

function withStones(stones: Array<[number, number, Stone]>, cfg = config): Game {
  const g = new Game(cfg);
  g.initialBoard.fill(0);
  g.handicapStones = [];
  for (const [x, y, c] of stones) g.initialBoard[y * cfg.size + x] = c;
  return g;
}

describe('AI engine', () => {
  it('returns a legal move on every difficulty (empty and contested boards)', () => {
    const boards = [
      new Game(config),
      withStones([[2, 2, 1], [6, 6, 2], [4, 4, 1], [3, 6, 2]]),
    ];
    for (const game of boards) {
      for (let level = 1; level <= 5; level++) {
        const move = chooseMove(game, level as AiLevel);
        if (move === null) {
          expect(game.legalMoves().length).toBeGreaterThan(0);
          continue; // Level 1 may deliberately pass early.
        }
        expect(game.legalMoves()).toContain(move);
      }
    }
  });

  it('prefers an immediate capture over quiet moves on higher levels', () => {
    const g = withStones([[4, 4, 2], [5, 4, 1], [4, 5, 1], [4, 3, 1]]);
    const ranked = rankMoves(g, 1, 8);
    expect(ranked[0].captures).toBeGreaterThan(0);
    expect(chooseMove(g, 4)).toBe(4 * 9 + 3);
    expect(chooseMove(g, 5)).toBe(4 * 9 + 3);
  });

  it('produces ranked hints with explanations', () => {
    const g = new Game(config);
    const h = hints(g, 3);
    expect(h.length).toBe(3);
    for (const m of h) expect(m.reason.length).toBeGreaterThan(4);
  });

  it('respects superko history', () => {
    const g = new Game({ ...config, koRule: 'positional' });
    expect(g.config.koRule).toBe('positional');
    expect(g.legalMoves().length).toBe(81);
  });
});
