import type { AiLevel } from '../ai';
import type { BoardSize, GameSnapshot, RuleConfig, ScoreResult } from '../engine';

export type Screen = 'home' | 'setup' | 'game' | 'training' | 'puzzles' | 'history' | 'leaderboard' | 'settings';
export type Mode = 'computer' | 'local' | 'online' | 'ifp-classroom' | 'ifp-tournament';
export type Language = 'id' | 'en';
export type Theme = 'dark' | 'light' | 'wood';
export type TimeControlType = 'none' | 'fischer' | 'byoyomi';

export interface TimeControl {
  type: TimeControlType;
  mainSeconds: number;
  increment: number;
  byoyomiSeconds: number;
  periods: number;
}

export interface Setup {
  mode: Mode;
  size: BoardSize;
  ruleset: RuleConfig['ruleset'];
  komi: number;
  handicap: number;
  aiLevel: AiLevel;
  time: TimeControl;
  blackName: string;
  whiteName: string;
  ruleVariant: RuleConfig['koRule'];
  suicideAllowed: boolean;
  roomCode: string;
  gtpUrl: string;
}

export interface Settings {
  language: Language;
  theme: Theme;
  stoneStyle: 'classic' | 'glass' | 'flat';
  sound: boolean;
  animation: boolean;
  showCoordinates: boolean;
  hintCount: number;
  leaderboardEnabled: boolean;
  analyticsAllowed: boolean;
  autosave: boolean;
  gtpUrl: string;
}

export interface ClockState {
  black: number;
  white: number;
  periods: { 1: number; 2: number };
  running: boolean;
}

export interface Profile {
  xp: number;
  level: number;
  elo: number;
  wins: number;
  losses: number;
  draws: number;
  gamesPlayed: number;
  badges: string[];
  dailyDate: string;
  dailyProgress: number;
  lastGameAt?: string;
}

export type SerializedSnapshot = Omit<GameSnapshot, 'initialBoard' | 'board' | 'moves' | 'result'> & {
  initialBoard: number[];
  board: number[];
  moves: Array<Omit<GameSnapshot['moves'][number], 'board'> & { board: number[] }>;
  result?: Omit<ScoreResult, 'territoryMap'> & { territoryMap: number[] };
};

export interface SavedGame {
  id: string;
  at: string;
  mode: Mode;
  names: { black: string; white: string };
  snapshot: SerializedSnapshot;
  result?: ScoreResult;
  durationSeconds: number;
}

export interface OnlineState {
  connected: boolean;
  roomCode: string;
  role: 'black' | 'white' | null;
  peers: { black: boolean; white: boolean };
  messages: Array<{ from: string; text: string; at: string }>;
  error: string;
  reconnecting: boolean;
}

export const defaultSetup: Setup = {
  mode: 'computer',
  size: 9,
  ruleset: 'japanese',
  komi: 6.5,
  handicap: 0,
  aiLevel: 3,
  time: { type: 'fischer', mainSeconds: 600, increment: 5, byoyomiSeconds: 30, periods: 3 },
  blackName: 'Hitam',
  whiteName: 'Putih',
  ruleVariant: 'simple',
  suicideAllowed: false,
  roomCode: '',
  gtpUrl: '',
};

export const defaultSettings: Settings = {
  language: 'id',
  theme: 'dark',
  stoneStyle: 'classic',
  sound: true,
  animation: true,
  showCoordinates: true,
  hintCount: 3,
  leaderboardEnabled: true,
  analyticsAllowed: false,
  autosave: true,
  gtpUrl: '',
};

export const defaultProfile: Profile = {
  xp: 0,
  level: 1,
  elo: 1200,
  wins: 0,
  losses: 0,
  draws: 0,
  gamesPlayed: 0,
  badges: [],
  dailyDate: '',
  dailyProgress: 0,
};

export function xpForLevel(level: number): number {
  return 100 + (level - 1) * 80;
}

export function levelFromXp(xp: number): number {
  let level = 1;
  let remaining = xp;
  while (remaining >= xpForLevel(level) && level < 100) {
    remaining -= xpForLevel(level);
    level++;
  }
  return level;
}

export function eloDelta(winnerElo: number, loserElo: number, k = 24): number {
  const expected = 1 / (1 + 10 ** ((loserElo - winnerElo) / 400));
  return Math.round(k * (1 - expected));
}

export function ruleConfigFromSetup(setup: Setup): RuleConfig {
  return {
    size: setup.size,
    ruleset: setup.ruleset,
    komi: setup.komi,
    handicap: setup.handicap,
    suicideAllowed: setup.suicideAllowed,
    koRule: setup.ruleVariant,
    scoring: setup.ruleset === 'chinese' ? 'area' : 'territory',
  };
}

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}
