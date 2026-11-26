import { boardHash, cloneBoard, createBoard, emptyPoints, getGroup, idx, neighbors, xy } from './board';
import { effectiveKomi, handicapPoints } from './handicap';
import { emptyContext, tryMove, type MoveContext } from './rules';
import { guessDeadStones, scoreBoard } from './scoring';
import type { Color, GameSnapshot, MoveRecord, MoveResult, RuleConfig, ScoreResult } from './types';

export class Game {
  config: RuleConfig;
  initialBoard: Int8Array;
  moves: MoveRecord[] = [];
  cursor = 0;
  captures: { 1: number; 2: number } = { 1: 0, 2: 0 };
  passes = 0;
  finished = false;
  result?: ScoreResult;
  handicapStones: number[] = [];

  constructor(config: RuleConfig) {
    this.config = { ...config, komi: effectiveKomi(config.ruleset, config.handicap, config.komi) };
    this.initialBoard = createBoard(config.size);
    this.handicapStones = handicapPoints(config.size, config.handicap);
    for (const p of this.handicapStones) this.initialBoard[p] = 1;
  }

  get size(): number {
    return this.config.size;
  }

  get currentPlayer(): Color {
    // Handicap stones count as Black's first move, so White starts.
    const offset = this.handicapStones.length > 0 ? 1 : 0;
    return (this.cursor + offset) % 2 === 0 ? 1 : 2;
  }

  board(): Int8Array {
    if (this.cursor === 0) return cloneBoard(this.initialBoard);
    return cloneBoard(this.moves[this.cursor - 1].board);
  }

  activeMoves(): MoveRecord[] {
    return this.moves.slice(0, this.cursor);
  }

  private positions(): Int8Array[] {
    return [this.initialBoard, ...this.activeMoves().map((m) => m.board)];
  }

  private koContext(): MoveContext {
    const positions = this.positions();
    const ctx = emptyContext();
    ctx.nextPlayer = this.currentPlayer === 1 ? 2 : 1;
    if (this.config.koRule === 'positional' || this.config.koRule === 'situational') {
      positions.forEach((b, i) => {
        const h = boardHash(b);
        if (this.config.koRule === 'positional') ctx.forbidden.add(h);
        ctx.forbiddenSituational.add(`${h}:${i % 2 === 0 ? 1 : 2}`);
      });
    } else if (positions.length >= 2) {
      // Simple ko: forbid recreating the position before the opponent's last move.
      ctx.forbidden.add(boardHash(positions[positions.length - 2]));
    }
    return ctx;
  }

  legalMoves(color: Color = this.currentPlayer): number[] {
    const board = this.board();
    const ctx = this.koContext();
    ctx.nextPlayer = color === 1 ? 2 : 1;
    return emptyPoints(board).filter((p) => tryMove(board, this.config, color, p, ctx).ok);
  }

  isLegal(index: number, color: Color = this.currentPlayer): MoveResult {
    return tryMove(this.board(), this.config, color, index, this.koContext());
  }

  /** Public rule check used by AI/hints; includes ko context. */
  checkMove(index: number, color: Color = this.currentPlayer): MoveResult {
    return this.isLegal(index, color);
  }

  /** index = null means pass. */
  play(index: number | null): MoveResult {
    if (this.finished) return { ok: false, reason: 'finished' };
    const color = this.currentPlayer;
    const board = this.board();
    let nextBoard = board;
    let capturedCount = 0;

    if (index !== null) {
      const r = tryMove(board, this.config, color, index, this.koContext());
      if (!r.ok) return r;
      nextBoard = r.board!;
      capturedCount = r.captured!.length;
    }

    this.moves = this.activeMoves(); // discard redo branch
    const n = this.moves.length + 1;
    const { x, y } = index === null ? { x: -1, y: -1 } : xy(this.size, index);
    const record: MoveRecord = {
      n,
      type: index === null ? 'pass' : 'move',
      color,
      index: index ?? undefined,
      x: index === null ? undefined : x,
      y: index === null ? undefined : y,
      captured: capturedCount,
      board: cloneBoard(nextBoard),
    };
    this.moves.push(record);
    this.cursor = this.moves.length;
    this.captures[color] += capturedCount;
    this.passes = index === null ? this.passes + 1 : 0;
    if (this.passes >= 2) this.finish();
    return { ok: true, board: cloneBoard(nextBoard), captured: [] };
  }

  pass(): MoveResult {
    return this.play(null);
  }

  resign(color: Color): void {
    this.finished = true;
    const r = scoreBoard(this.board(), this.config, this.captures, guessDeadStones(this.board(), this.config));
    r.winner = color === 1 ? 2 : 1;
    r.margin = 999;
    this.result = r;
  }

  finish(dead?: number[]): ScoreResult {
    const board = this.board();
    this.result = scoreBoard(board, this.config, this.captures, dead ?? guessDeadStones(board, this.config));
    this.finished = true;
    return this.result;
  }

  undo(): boolean {
    if (this.cursor === 0) return false;
    this.cursor--;
    this.recompute();
    return true;
  }

  redo(): boolean {
    if (this.cursor >= this.moves.length) return false;
    this.cursor++;
    this.recompute();
    return true;
  }

  goto(n: number): boolean {
    if (n < 0 || n > this.moves.length) return false;
    this.cursor = n;
    this.recompute();
    return true;
  }

  private recompute(): void {
    this.captures = { 1: 0, 2: 0 };
    for (const m of this.activeMoves()) this.captures[m.color] += m.captured;
    const last = this.activeMoves().slice(-2);
    this.passes = last.length === 2 && last.every((m) => m.type === 'pass') ? 2 : 0;
    this.finished = false;
    this.result = undefined;
  }

  snapshot(): GameSnapshot {
    return {
      config: { ...this.config },
      initialBoard: cloneBoard(this.initialBoard),
      board: this.board(),
      moves: this.moves.map((m) => ({ ...m, board: cloneBoard(m.board) })),
      cursor: this.cursor,
      captures: { ...this.captures },
      passes: this.passes,
      finished: this.finished,
      result: this.result ? { ...this.result, territoryMap: cloneBoard(this.result.territoryMap as Int8Array) } : undefined,
      handicapStones: [...this.handicapStones],
    };
  }

  static fromSnapshot(s: GameSnapshot): Game {
    const g = new Game(s.config);
    g.initialBoard = cloneBoard(s.initialBoard);
    g.moves = s.moves.map((m) => ({ ...m, board: cloneBoard(m.board) }));
    g.cursor = s.cursor;
    g.captures = { ...s.captures };
    g.passes = s.passes;
    g.finished = s.finished;
    g.result = s.result;
    g.handicapStones = [...s.handicapStones];
    return g;
  }

  libertyMap(): number[] {
    return this.legalMoves(this.currentPlayer);
  }

  groupAt(index: number) {
    const board = this.board();
    return board[index] === 0 ? null : getGroup(board, this.size, index);
  }

  coord(index: number): string {
    const { x, y } = xy(this.size, index);
    return `${String.fromCharCode(65 + x)}${this.size - y}`;
  }

  at(x: number, y: number): number {
    return idx(this.size, x, y);
  }

  neighborsOf(index: number): number[] {
    return neighbors(this.size, index);
  }
}
