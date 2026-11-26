import { idx, parseSgfCoord, xy } from '../engine/board';
import type { Color, Game } from '../engine';
import { chooseMove, type AiLevel } from './engine';

/** Optional GTP-compatible bridge. Protocol documented in docs/architecture.md. */
export class GtpAdapter {
  constructor(private url: string, private timeoutMs = 5000) {}

  bestMove(game: Game, color: Color): Promise<number | null> {
    return new Promise((resolve, reject) => {
      let ws: WebSocket;
      try {
        ws = new WebSocket(this.url);
      } catch (e) {
        reject(e);
        return;
      }
      const timer = setTimeout(() => {
        ws.close();
        reject(new Error('GTP engine timeout'));
      }, this.timeoutMs);
      const done = (value: number | null, error?: Error) => {
        clearTimeout(timer);
        ws.close();
        error ? reject(error) : resolve(value);
      };
      ws.onopen = () => {
        const board = Array.from(game.board());
        ws.send(
          JSON.stringify({
            type: 'gtp',
            command: 'genmove',
            color: color === 1 ? 'B' : 'W',
            size: game.size,
            komi: game.config.komi,
            board,
            rules: game.config.ruleset,
          }),
        );
      };
      ws.onerror = () => done(null, new Error('GTP engine unavailable'));
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as { type?: string; move?: string; error?: string };
          if (msg.type !== 'gtp-response') return;
          if (msg.error) return done(null, new Error(msg.error));
          const move = (msg.move ?? 'pass').trim();
          if (move.toLowerCase() === 'pass' || move === 'tt') return done(null);
          const letter = move[0].toUpperCase();
          const digits = move.slice(1);
          const col = letter.charCodeAt(0) - 65 - (letter > 'I' ? 1 : 0);
          const row = Number(digits) - 1;
          if (!Number.isInteger(row) || col < 0 || col >= game.size || row < 0 || row >= game.size) {
            return done(null, new Error(`GTP move tidak valid: ${move}`));
          }
          done(idx(game.size, col, game.size - 1 - row));
        } catch (e) {
          done(null, e instanceof Error ? e : new Error('GTP response invalid'));
        }
      };
    });
  }
}

/** Local engine first-class; GTP is used only when configured and available. */
export async function getEngineMove(game: Game, level: AiLevel, gtpUrl?: string): Promise<number | null> {
  if (level === 5 && gtpUrl) {
    try {
      return await new GtpAdapter(gtpUrl).bestMove(game, game.currentPlayer);
    } catch {
      // Offline/unavailable engine: fall back to the strong local search.
    }
  }
  return chooseMove(game, level);
}

export function gtpMoveToIndex(size: number, move: string): number | null {
  if (move.toLowerCase() === 'pass') return null;
  return parseSgfCoord(size, move.toLowerCase());
}

export function indexToGtp(game: Game, index: number): string {
  const { x, y } = xy(game.size, index);
  const letter = String.fromCharCode(65 + x + (x >= 8 ? 1 : 0));
  return `${letter}${game.size - y}`;
}
