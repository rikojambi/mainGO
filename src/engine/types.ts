export type Stone = 0 | 1 | 2;
export type Color = 1 | 2;
export type BoardSize = 9 | 13 | 19;
export type RuleSet = 'japanese' | 'chinese';
export type KoRule = 'simple' | 'positional' | 'situational';
export type ScoringMethod = 'area' | 'territory';

export interface RuleConfig {
  size: BoardSize;
  ruleset: RuleSet;
  komi: number;
  handicap: number;
  suicideAllowed: boolean;
  koRule: KoRule;
  scoring: ScoringMethod;
}

export interface Group {
  stones: number[];
  liberties: number[];
}

export interface MoveResult {
  ok: boolean;
  reason?: 'occupied' | 'suicide' | 'ko' | 'finished' | 'invalid';
  board?: Int8Array;
  captured?: number[];
}

export interface MoveRecord {
  n: number;
  type: 'move' | 'pass';
  color: Color;
  index?: number;
  x?: number;
  y?: number;
  captured: number;
  board: Int8Array;
}

export interface ScoreResult {
  blackTerritory: number;
  whiteTerritory: number;
  blackStones: number;
  whiteStones: number;
  blackPrisoners: number;
  whitePrisoners: number;
  komi: number;
  black: number;
  white: number;
  winner: Color | null;
  margin: number;
  territoryMap: Int8Array; // 0 neutral, 1 black, 2 white
}

export interface GameSnapshot {
  config: RuleConfig;
  initialBoard: Int8Array;
  board: Int8Array;
  moves: MoveRecord[];
  cursor: number;
  captures: { 1: number; 2: number };
  passes: number;
  finished: boolean;
  result?: ScoreResult;
  handicapStones: number[];
}
