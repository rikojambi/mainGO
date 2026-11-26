import { idx } from './board';
import type { BoardSize } from './types';

const TABLE: Record<BoardSize, Array<[number, number]>> = {
  9: [
    [2, 6], [6, 2], [6, 6], [2, 2],
    [4, 4], [2, 4], [6, 4], [4, 2], [4, 6],
  ],
  13: [
    [3, 9], [9, 3], [9, 9], [3, 3],
    [6, 6], [3, 6], [9, 6], [6, 3], [6, 9],
  ],
  19: [
    [15, 3], [3, 15], [15, 15], [3, 3],
    [9, 9], [3, 9], [15, 9], [9, 3], [9, 15],
  ],
};

/** Standard handicap placement order (star points, centre last for odd counts). */
export function handicapPoints(size: BoardSize, handicap: number): number[] {
  if (handicap <= 1) return [];
  const n = Math.min(9, Math.floor(handicap));
  const points = TABLE[size].slice(0, n);
  if (n === 5 || n === 7) {
    const center = points[4];
    points.splice(4, 1);
    points.push(center);
  }
  return points.map(([x, y]) => idx(size, x, y));
}

export function effectiveKomi(ruleset: 'japanese' | 'chinese', handicap: number, requested: number): number {
  if (handicap >= 2) return ruleset === 'japanese' ? 0.5 : Math.max(0.5, requested - (handicap - 1));
  return requested;
}
