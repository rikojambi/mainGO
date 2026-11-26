import { memo, useMemo, useRef, type Ref } from 'react';
import { getGroup, neighbors, xy } from '../engine/board';
import type { Color } from '../engine';

interface BoardProps {
  board: Int8Array;
  size: number;
  onPlace?: (index: number) => void;
  lastMove?: { index: number; color: Color };
  hints?: number[];
  legalPoints?: number[];
  territoryMap?: Int8Array | number[];
  showCoordinates?: boolean;
  animate?: boolean;
  stoneStyle?: 'classic' | 'glass' | 'flat';
  highlightGroup?: number[];
  illegalPoint?: number;
  disabled?: boolean;
  svgRef?: Ref<SVGSVGElement>;
  className?: string;
  label?: string;
}

const starPoints: Record<number, Array<[number, number]>> = {
  9: [[2, 2], [2, 6], [4, 4], [6, 2], [6, 6]],
  13: [[3, 3], [3, 9], [6, 6], [9, 3], [9, 9]],
  19: [[3, 3], [3, 9], [3, 15], [9, 3], [9, 9], [9, 15], [15, 3], [15, 9], [15, 15]],
};

function BoardComponent({
  board, size, onPlace, lastMove, hints = [], legalPoints = [], territoryMap,
  showCoordinates = true, animate = true, stoneStyle = 'classic', highlightGroup = [],
  illegalPoint, disabled = false, svgRef, className = '', label = 'Papan Go',
}: BoardProps) {
  const touchLock = useRef<{ index: number; at: number } | null>(null);
  const pad = showCoordinates ? 0.95 : 0.45;
  const max = size - 1;
  const viewBox = `${-pad} ${-pad} ${size - 1 + pad * 2} ${size - 1 + pad * 2}`;
  const stars = starPoints[size] ?? [];
  const highlight = useMemo(() => new Set(highlightGroup), [highlightGroup]);
  const hintSet = useMemo(() => new Set(hints), [hints]);
  const legalSet = useMemo(() => new Set(legalPoints), [legalPoints]);

  const handle = (index: number) => {
    if (disabled || !onPlace) return;
    const now = Date.now();
    if (touchLock.current && touchLock.current.index === index && now - touchLock.current.at < 400) return;
    touchLock.current = { index, at: now };
    onPlace(index);
  };

  return (
    <svg
      ref={svgRef}
      viewBox={viewBox}
      className={`w-full h-full touch-none select-none ${className}`}
      role="img"
      aria-label={label}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="wood-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e7c98d" />
          <stop offset="45%" stopColor="#d9b271" />
          <stop offset="100%" stopColor="#c99a57" />
        </linearGradient>
        <radialGradient id="stone-black" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#5b6470" />
          <stop offset="45%" stopColor="#222831" />
          <stop offset="100%" stopColor="#05070a" />
        </radialGradient>
        <radialGradient id="stone-white" cx="35%" cy="28%" r="78%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#f0ecdf" />
          <stop offset="100%" stopColor="#b9b3a4" />
        </radialGradient>
        <filter id="stone-shadow" x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="0.06" stdDeviation="0.06" floodOpacity="0.45" />
        </filter>
      </defs>

      <rect x={-pad} y={-pad} width={size - 1 + pad * 2} height={size - 1 + pad * 2} rx="0.2" fill="#8a6334" />
      <rect x={-0.38} y={-0.38} width={size - 1 + 0.76} height={size - 1 + 0.76} fill="url(#wood-bg)" />
      <rect x={-0.38} y={-0.38} width={size - 1 + 0.76} height={size - 1 + 0.76} fill="none" stroke="#6f4b21" strokeWidth="0.035" />

      {Array.from({ length: size }, (_, i) => (
        <g key={`grid-${i}`} stroke="#5b3d1d" strokeWidth="0.025" opacity="0.85">
          <line x1={i} y1={0} x2={i} y2={max} />
          <line x1={0} y1={i} x2={max} y2={i} />
        </g>
      ))}
      {stars.map(([x, y]) => <circle key={`star-${x}-${y}`} cx={x} cy={y} r="0.09" fill="#5b3d1d" />)}

      {showCoordinates && (
        <g fill="#6b4a25" fontSize="0.42" fontFamily="monospace" fontWeight="bold">
          {Array.from({ length: size }, (_, i) => (
            <g key={`coord-${i}`}>
              <text x={i} y={-0.52} textAnchor="middle">{String.fromCharCode(65 + i)}</text>
              <text x={-0.55} y={i + 0.14} textAnchor="middle">{size - i}</text>
            </g>
          ))}
        </g>
      )}

      {territoryMap && Array.from(territoryMap).map((owner, i) => {
        if (owner !== 1 && owner !== 2) return null;
        const { x, y } = xy(size, i);
        return <rect key={`terr-${i}`} x={x - 0.16} y={y - 0.16} width="0.32" height="0.32" rx="0.05" fill={owner === 1 ? '#111827' : '#f8fafc'} opacity="0.62" />;
      })}

      {legalSet.size > 0 && Array.from(legalSet).map((i) => {
        if (board[i] !== 0) return null;
        const { x, y } = xy(size, i);
        return <circle key={`lib-${i}`} cx={x} cy={y} r="0.12" fill="#16a34a" opacity="0.7" />;
      })}

      {hintSet.size > 0 && Array.from(hintSet).map((i, n) => {
        const { x, y } = xy(size, i);
        return (
          <g key={`hint-${i}`} className="hint-marker">
            <circle cx={x} cy={y} r="0.42" fill="none" stroke="#22d3ee" strokeWidth="0.08" />
            <circle cx={x + 0.28} cy={y - 0.3} r="0.2" fill="#22d3ee" />
            <text x={x + 0.28} y={y - 0.23} textAnchor="middle" fontSize="0.24" fill="#06212a" fontWeight="bold">{n + 1}</text>
          </g>
        );
      })}

      {illegalPoint !== undefined && (() => {
        const { x, y } = xy(size, illegalPoint);
        return (
          <g stroke="#ef4444" strokeWidth="0.1" opacity="0.95">
            <line x1={x - 0.28} y1={y - 0.28} x2={x + 0.28} y2={y + 0.28} />
            <line x1={x + 0.28} y1={y - 0.28} x2={x - 0.28} y2={y + 0.28} />
          </g>
        );
      })()}

      {Array.from(board).map((stone, i) => {
        if (stone === 0) return null;
        const { x, y } = xy(size, i);
        const isLast = lastMove?.index === i;
        const isHighlighted = highlight.has(i);
        const pop = animate && isLast ? 'stone-pop' : '';
        const fill = stone === 1 ? 'url(#stone-black)' : 'url(#stone-white)';
        const stroke = stoneStyle === 'flat' ? 'none' : stoneStyle === 'glass' ? (stone === 1 ? '#4fd1c5' : '#ffffff') : undefined;
        return (
          <g key={`stone-${i}-${stone}`} className={pop} filter="url(#stone-shadow)">
            {isHighlighted && <circle cx={x} cy={y} r="0.51" fill="none" stroke="#22d3ee" strokeWidth="0.07" />}
            <circle cx={x} cy={y} r="0.455" fill={fill} stroke={stroke} strokeWidth="0.045" />
            {stoneStyle === 'glass' && <ellipse cx={x - 0.14} cy={y - 0.16} rx="0.14" ry="0.08" fill="#fff" opacity="0.22" />}
            {isLast && (
              <circle cx={x} cy={y} r="0.19" fill="none" stroke={stone === 1 ? '#f87171' : '#2563eb'} strokeWidth="0.055" />
            )}
          </g>
        );
      })}

      {!disabled && Array.from({ length: size * size }, (_, i) => {
        const { x, y } = xy(size, i);
        return (
          <circle
            key={`hit-${i}`}
            cx={x} cy={y} r="0.47"
            fill="transparent"
            className="cursor-pointer"
            onPointerDown={(e) => { e.preventDefault(); handle(i); }}
            role="button"
            aria-label={`${String.fromCharCode(65 + x)}${size - y}`}
          />
        );
      })}
    </svg>
  );
}

export const Board = memo(BoardComponent);

/** Helpers used by smart-board overlays. */
export function groupIndices(board: Int8Array, size: number, index: number): number[] {
  if (board[index] === 0) return [];
  return getGroup(board, size, index).stones;
}

export function libertyPoints(board: Int8Array, size: number, index: number): number[] {
  if (board[index] === 0) return [];
  return getGroup(board, size, index).liberties;
}

export function adjacentPoints(board: Int8Array, size: number, index: number): number[] {
  return neighbors(size, index).filter((n) => board[n] === 0);
}
