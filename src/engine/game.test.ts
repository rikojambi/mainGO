import { describe, expect, it } from 'vitest';
import { idx } from './board';
import { Game } from './game';
import { scoreBoard } from './scoring';
import { parseSgf, toSgf } from './sgf';
import type { RuleConfig } from './types';

const base: RuleConfig = {
  size: 9,
  ruleset: 'japanese',
  komi: 6.5,
  handicap: 0,
  suicideAllowed: false,
  koRule: 'simple',
  scoring: 'territory',
};

function setup(stones: Array<[number, number, 1 | 2]>, config: RuleConfig = base): Game {
  const g = new Game(config);
  g.initialBoard.fill(0);
  g.handicapStones = [];
  for (const [x, y, c] of stones) g.initialBoard[idx(9, x, y)] = c;
  return g;
}

describe('Go rules engine', () => {
  it('captures a group that loses its last liberty', () => {
    const g = setup([
      [1, 2, 1], [2, 1, 1], [3, 2, 1],
      [2, 2, 2],
    ]);
    const r = g.play(idx(9, 2, 3));
    expect(r.ok).toBe(true);
    expect(g.board()[idx(9, 2, 2)]).toBe(0);
    expect(g.captures[1]).toBe(1);
  });

  it('rejects suicide and allows it only when configured', () => {
    const surrounded = setup([
      [1, 1, 2], [3, 1, 2], [2, 0, 2], [2, 2, 2],
    ]);
    expect(surrounded.play(idx(9, 2, 1)).reason).toBe('suicide');
    const allowed = new Game({ ...base, suicideAllowed: true });
    allowed.initialBoard.fill(0);
    allowed.handicapStones = [];
    for (const [x, y] of [[1, 1], [3, 1], [2, 0], [2, 2]]) allowed.initialBoard[idx(9, x, y)] = 2;
    expect(allowed.play(idx(9, 2, 1)).ok).toBe(true);
    expect(allowed.board()[idx(9, 2, 1)]).toBe(0);
  });

  it('enforces simple ko', () => {
    const g = setup([
      [1, 2, 1], [2, 1, 1], [3, 2, 1],
      [2, 2, 2], [1, 3, 2], [3, 3, 2], [2, 4, 2],
    ]);
    expect(g.currentPlayer).toBe(1);
    expect(g.play(idx(9, 2, 3)).ok).toBe(true);
    expect(g.captures[1]).toBe(1);
    expect(g.currentPlayer).toBe(2);
    const ko = g.play(idx(9, 2, 2));
    expect(ko.ok).toBe(false);
    expect(ko.reason).toBe('ko');
  });

  it('ends the game after two passes and scores area/territory', () => {
    const g = setup([
      [1, 1, 1], [2, 1, 1], [1, 2, 1],
      [7, 7, 2], [6, 7, 2], [7, 6, 2],
    ]);
    g.play(null);
    g.play(null);
    expect(g.finished).toBe(true);
    expect(g.result).toBeDefined();
    expect(g.result!.winner).not.toBeNull();

    const chinese = scoreBoard(g.board(), { ...base, ruleset: 'chinese', scoring: 'area', komi: 7.5 }, { 1: 0, 2: 0 });
    expect(chinese.black).toBeGreaterThan(0);
    expect(chinese.white).toBeGreaterThan(0);
  });

  it('undo/redo/goto restore board and captures', () => {
    const g = new Game(base);
    const p = idx(9, 2, 2);
    g.play(p);
    g.play(idx(9, 6, 6));
    expect(g.moves.length).toBe(2);
    g.undo();
    expect(g.board()[idx(9, 6, 6)]).toBe(0);
    g.redo();
    expect(g.board()[idx(9, 6, 6)]).toBe(2);
    g.goto(0);
    expect(g.cursor).toBe(0);
  });

  it('places handicap stones and lets White move first', () => {
    const g = new Game({ ...base, handicap: 2 });
    expect(g.handicapStones.length).toBe(2);
    expect(g.currentPlayer).toBe(2);
    expect(g.board()[g.handicapStones[0]]).toBe(1);
  });

  it('round-trips SGF including setup and moves', () => {
    const g = new Game(base);
    g.play(idx(9, 2, 2));
    g.play(idx(9, 6, 6));
    g.play(null);
    const sgf = toSgf(g.snapshot(), { black: 'Budi', white: 'Sari' });
    const parsed = parseSgf(sgf);
    expect(parsed.game.moves.length).toBe(3);
    expect(parsed.game.board()[idx(9, 2, 2)]).toBe(1);
    expect(parsed.game.board()[idx(9, 6, 6)]).toBe(2);
    expect(parsed.meta.black).toBe('Budi');
  });
});
