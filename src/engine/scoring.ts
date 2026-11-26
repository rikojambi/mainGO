import { cloneBoard, countStones, neighbors } from './board';
import type { Color, RuleConfig, ScoreResult } from './types';

/**
 * Area and territory scoring. `dead` contains indices of stones both players
 * agree are dead; they are removed as prisoners before counting territory.
 */
export function scoreBoard(
  board: Int8Array,
  config: RuleConfig,
  captures: { 1: number; 2: number },
  dead: number[] = [],
): ScoreResult {
  const size = config.size;
  const working = cloneBoard(board);
  let blackPrisoners = captures[1]; // white stones captured by black
  let whitePrisoners = captures[2]; // black stones captured by white
  for (const p of dead) {
    if (working[p] === 1) whitePrisoners++;
    else if (working[p] === 2) blackPrisoners++;
    working[p] = 0;
  }

  const territoryMap = new Int8Array(board.length);
  const visited = new Uint8Array(board.length);
  let blackTerritory = 0;
  let whiteTerritory = 0;

  for (let i = 0; i < working.length; i++) {
    if (working[i] !== 0 || visited[i]) continue;
    const stack = [i];
    visited[i] = 1;
    const region: number[] = [];
    let touchesBlack = false;
    let touchesWhite = false;
    while (stack.length) {
      const p = stack.pop()!;
      region.push(p);
      for (const n of neighbors(size, p)) {
        if (working[n] === 0 && !visited[n]) {
          visited[n] = 1;
          stack.push(n);
        } else if (working[n] === 1) touchesBlack = true;
        else if (working[n] === 2) touchesWhite = true;
      }
    }
    let owner: Color | null = null;
    if (touchesBlack && !touchesWhite) {
      owner = 1;
      blackTerritory += region.length;
    } else if (touchesWhite && !touchesBlack) {
      owner = 2;
      whiteTerritory += region.length;
    }
    for (const p of region) territoryMap[p] = owner ?? 0;
  }

  const blackStones = countStones(working, 1);
  const whiteStones = countStones(working, 2);
  const useArea = config.scoring === 'area' && config.ruleset === 'chinese';
  const black = (useArea ? blackStones : 0) + blackTerritory + blackPrisoners;
  const white = (useArea ? whiteStones : 0) + whiteTerritory + whitePrisoners + config.komi;
  const margin = Math.abs(black - white);

  return {
    blackTerritory,
    whiteTerritory,
    blackStones,
    whiteStones,
    blackPrisoners,
    whitePrisoners,
    komi: config.komi,
    black,
    white,
    winner: margin < 0.001 ? null : black > white ? 1 : 2,
    margin,
    territoryMap,
  };
}

/** Dead-stone heuristic used by review/AI; empty board regions next to a fully
 * surrounded opposing group are treated as dead. Returns candidate indices. */
export function guessDeadStones(board: Int8Array, config: RuleConfig): number[] {
  const dead: number[] = [];
  const seen = new Uint8Array(board.length);
  for (let i = 0; i < board.length; i++) {
    if (board[i] === 0 || seen[i]) continue;
    const color = board[i];
    const stack = [i];
    seen[i] = 1;
    let liberties = 0;
    const stones: number[] = [];
    while (stack.length) {
      const p = stack.pop()!;
      stones.push(p);
      for (const n of neighbors(config.size, p)) {
        if (board[n] === 0) liberties++;
        else if (board[n] === color && !seen[n]) {
          seen[n] = 1;
          stack.push(n);
        }
      }
    }
    // A group with <= 1 liberty at the end of the game is usually dead.
    if (liberties <= 1 && stones.length > 0) dead.push(...stones);
  }
  return dead;
}
