import type { Color, Group, Stone } from './types';

export const other = (c: Color): Color => (c === 1 ? 2 : 1);

export function createBoard(size: number): Int8Array {
  return new Int8Array(size * size);
}

export function cloneBoard(board: Int8Array): Int8Array {
  return new Int8Array(board);
}

export function idx(size: number, x: number, y: number): number {
  return y * size + x;
}

export function xy(size: number, index: number): { x: number; y: number } {
  return { x: index % size, y: Math.floor(index / size) };
}

export function inBounds(size: number, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < size && y < size;
}

export function neighbors(size: number, index: number): number[] {
  const { x, y } = xy(size, index);
  const out: number[] = [];
  if (x > 0) out.push(index - 1);
  if (x < size - 1) out.push(index + 1);
  if (y > 0) out.push(index - size);
  if (y < size - 1) out.push(index + size);
  return out;
}

/** Flood-fill a stone group and collect its distinct liberties. */
export function getGroup(board: Int8Array, size: number, start: number): Group {
  const color = board[start];
  if (color === 0) return { stones: [], liberties: [] };
  const seen = new Uint8Array(board.length);
  const stones: number[] = [];
  const lib = new Set<number>();
  const stack = [start];
  seen[start] = 1;
  while (stack.length) {
    const p = stack.pop()!;
    stones.push(p);
    for (const n of neighbors(size, p)) {
      if (board[n] === 0) lib.add(n);
      else if (board[n] === color && !seen[n]) {
        seen[n] = 1;
        stack.push(n);
      }
    }
  }
  return { stones, liberties: [...lib] };
}

export function boardHash(board: Int8Array): string {
  // Fast, collision-resistant enough for ko comparison on Go boards.
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < board.length; i++) {
    const v = board[i] + 1;
    h1 = Math.imul(h1 ^ v, 0x01000193);
    h2 = Math.imul(h2 + v * (i + 1), 0x85ebca6b);
  }
  return `${h1 >>> 0}:${h2 >>> 0}`;
}

export function countStones(board: Int8Array, color: Color): number {
  let n = 0;
  for (let i = 0; i < board.length; i++) if (board[i] === color) n++;
  return n;
}

export function emptyPoints(board: Int8Array): number[] {
  const out: number[] = [];
  for (let i = 0; i < board.length; i++) if (board[i] === 0) out.push(i);
  return out;
}

export function sgfCoord(size: number, index: number): string {
  const { x, y } = xy(size, index);
  return String.fromCharCode(97 + x) + String.fromCharCode(97 + y);
}

export function parseSgfCoord(size: number, s: string): number | null {
  if (s.length < 2) return null;
  const x = s.charCodeAt(0) - 97;
  const y = s.charCodeAt(1) - 97;
  return inBounds(size, x, y) ? idx(size, x, y) : null;
}

/** True when the point is adjacent to at least one friendly stone. */
export function hasFriendlyNeighbor(board: Int8Array, size: number, index: number, color: Stone): boolean {
  return neighbors(size, index).some((n) => board[n] === color);
}
