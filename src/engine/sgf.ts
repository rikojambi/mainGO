import { cloneBoard, parseSgfCoord, sgfCoord } from './board';
import { Game } from './game';
import type { BoardSize, Color, GameSnapshot, RuleConfig } from './types';

export interface SgfMeta {
  black?: string;
  white?: string;
  event?: string;
}

interface SgfNode {
  props: Record<string, string[]>;
}

/** Small SGF FF[4] reader supporting the subset produced by this app. */
export function parseSgf(sgf: string): { game: Game; meta: SgfMeta } {
  const clean = sgf.trim();
  if (!clean.startsWith('(')) throw new Error('SGF tidak valid: harus diawali "("');
  let i = 0;
  const root: Record<string, string[]> = {};
  const nodes: SgfNode[] = [];
  let depth = 0;
  let current: Record<string, string[]> | null = root;

  const readPropValue = (src: string, at: number): { value: string; next: number } => {
    if (src[at] !== '[') return { value: '', next: at };
    let out = '';
    let j = at + 1;
    while (j < src.length && src[j] !== ']') {
      if (src[j] === '\\' && j + 1 < src.length) {
        j++;
        out += src[j] === 'n' ? '\n' : src[j];
      } else out += src[j];
      j++;
    }
    if (j >= src.length) throw new Error('SGF tidak valid: kurang "]"');
    return { value: out, next: j + 1 };
  };

  while (i < clean.length) {
    const ch = clean[i];
    if (ch === '(') {
      depth++;
      i++;
    } else if (ch === ')') {
      depth--;
      if (depth === 0) break;
      i++;
    } else if (ch === ';') {
      current = {};
      nodes.push({ props: current });
      i++;
    } else if (/[A-Za-z]/.test(ch)) {
      let prop = ch;
      if (/[A-Z]/.test(ch) && i + 1 < clean.length && /[A-Z]/.test(clean[i + 1])) {
        // Two-letter SGF identifiers such as PB, AW, RE, HA.
        prop = ch + clean[i + 1];
      }
      let j = i + prop.length;
      let value = '';
      const values: string[] = [];
      while (j < clean.length && clean[j] === '[') {
        const r = readPropValue(clean, j);
        value = r.value;
        values.push(value);
        j = r.next;
      }
      if (values.length > 0 && current) current[prop] = values;
      i = j;
    } else i++;
  }

  // SGF root properties live in the first node after ';'.
  const props = nodes[0]?.props ?? root;
  const size = Number(props.SZ?.[0] ?? 9) as BoardSize;
  if (![9, 13, 19].includes(size)) throw new Error(`Ukuran papan SGF ${size} tidak didukung`);
  const ruleset = /chinese|ch|c/i.test(props.RU?.[0] ?? '') ? 'chinese' : 'japanese';
  const config: RuleConfig = {
    size,
    ruleset,
    komi: Number(props.KM?.[0] ?? (ruleset === 'chinese' ? 7.5 : 6.5)),
    handicap: Number(props.HA?.[0] ?? 0),
    suicideAllowed: false,
    koRule: /superko|positional/i.test(props.RU?.[0] ?? '') ? 'positional' : 'simple',
    scoring: ruleset === 'chinese' ? 'area' : 'territory',
  };
  const game = new Game(config);
  game.initialBoard = cloneBoard(game.initialBoard).fill(0) as Int8Array;
  game.handicapStones = [];
  for (const p of props.AB ?? []) {
    const index = parseSgfCoord(size, p);
    if (index !== null) {
      game.initialBoard[index] = 1;
      game.handicapStones.push(index);
    }
  }
  for (const p of props.AW ?? []) {
    const index = parseSgfCoord(size, p);
    if (index !== null) game.initialBoard[index] = 2;
  }
  if (props.PL?.[0] === 'W' && game.handicapStones.length === 0) {
    game.handicapStones = [-1]; // force White to move without placing a stone
  }

  for (const node of nodes) {
    if (game.finished) break;
    const b = node.props.B?.[0];
    const w = node.props.W?.[0];
    if (b !== undefined) {
      const p = b === '' || b === 'tt' ? null : parseSgfCoord(size, b);
      if (b !== '' && b !== 'tt' && p === null) throw new Error(`Koordinat B tidak valid: ${b}`);
      game.play(p);
    } else if (w !== undefined) {
      const p = w === '' || w === 'tt' ? null : parseSgfCoord(size, w);
      if (w !== '' && w !== 'tt' && p === null) throw new Error(`Koordinat W tidak valid: ${w}`);
      game.play(p);
    }
  }

  return {
    game,
    meta: { black: props.PB?.[0], white: props.PW?.[0], event: props.EV?.[0] },
  };
}

export function toSgf(snapshot: GameSnapshot, meta: SgfMeta = {}): string {
  const c = snapshot.config;
  const parts: string[] = [
    '(;GM[1]FF[4]',
    `AP[ModernGoArena:1]`,
    `SZ[${c.size}]`,
    `RU[${c.ruleset === 'chinese' ? (c.koRule === 'positional' ? 'Chinese+Superko' : 'Chinese') : 'Japanese'}]`,
    `KM[${c.komi}]`,
    `HA[${snapshot.handicapStones.length && snapshot.handicapStones[0] >= 0 ? snapshot.handicapStones.length : 0}]`,
  ];
  if (meta.black) parts.push(`PB[${escapeSgf(meta.black)}]`);
  if (meta.white) parts.push(`PW[${escapeSgf(meta.white)}]`);
  if (meta.event) parts.push(`EV[${escapeSgf(meta.event)}]`);
  const setup: number[] = [];
  for (let i = 0; i < snapshot.initialBoard.length; i++) if (snapshot.initialBoard[i] === 1) setup.push(i);
  if (setup.length) parts.push(`AB[${setup.map((p) => sgfCoord(c.size, p)).join('][')}]`);
  const whiteSetup: number[] = [];
  for (let i = 0; i < snapshot.initialBoard.length; i++) if (snapshot.initialBoard[i] === 2) whiteSetup.push(i);
  if (whiteSetup.length) parts.push(`AW[${whiteSetup.map((p) => sgfCoord(c.size, p)).join('][')}]`);

  for (const m of snapshot.moves) {
    const letter = m.color === 1 ? 'B' : 'W';
    parts.push(`;${letter}[${m.type === 'pass' ? 'tt' : sgfCoord(c.size, m.index!)}]`);
  }
  if (snapshot.result) {
    const winner = snapshot.result.winner;
    if (winner) parts.push(`RE[${winner === 1 ? 'B' : 'W'}+${snapshot.result.margin === 999 ? 'Resign' : snapshot.result.margin} ]`.replace(' ]', ']'));
  }
  parts.push(')');
  return parts.join('');
}

function escapeSgf(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\]/g, '\\]');
}

export function gameToSgf(game: Game, meta: SgfMeta = {}): string {
  return toSgf(game.snapshot(), meta);
}

export type { Color };
