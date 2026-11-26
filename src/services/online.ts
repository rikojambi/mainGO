import type { RuleConfig, ScoreResult } from '../engine';
import type { Color } from '../engine';
import type { OnlineState } from '../store/model';

export interface OnlineStatePayload {
  board: number[];
  moves: Array<{ n: number; type: 'move' | 'pass'; color: Color; index?: number }>;
  currentPlayer: Color;
  captures: { 1: number; 2: number };
  passes: number;
  finished: boolean;
  result?: ScoreResult;
  peers: { black: boolean; white: boolean };
  clocks?: { 1: number; 2: number };
}

export type ServerMessage =
  | { type: 'room'; code: string; token: string; role: 'black' | 'white'; config: RuleConfig; state: OnlineStatePayload }
  | { type: 'state'; state: OnlineStatePayload }
  | { type: 'error'; message: string }
  | { type: 'chat'; from: string; text: string }
  | { type: 'notice'; text: string }
  | { type: 'result'; result: ScoreResult };

export interface OnlineHandlers {
  onMessage: (m: ServerMessage) => void;
  onConnection: (connected: boolean, reconnecting: boolean) => void;
}

function socketUrl(): string {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}/ws`;
}

export class OnlineClient {
  private ws: WebSocket | null = null;
  private queue: string[] = [];
  private reconnectTimer: number | null = null;
  private closedByUser = false;
  private handlers: OnlineHandlers;

  constructor(handlers: OnlineHandlers) {
    this.handlers = handlers;
  }

  connect(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) return;
    this.closedByUser = false;
    try {
      this.ws = new WebSocket(socketUrl());
    } catch {
      this.handlers.onConnection(false, false);
      return;
    }
    this.handlers.onConnection(false, true);
    this.ws.onopen = () => {
      this.handlers.onConnection(true, false);
      for (const msg of this.queue.splice(0)) this.ws?.send(msg);
    };
    this.ws.onclose = () => {
      this.handlers.onConnection(false, true);
      if (!this.closedByUser) this.scheduleReconnect();
    };
    this.ws.onerror = () => this.handlers.onConnection(false, true);
    this.ws.onmessage = (e) => {
      try {
        this.handlers.onMessage(JSON.parse(String(e.data)) as ServerMessage);
      } catch {
        this.handlers.onMessage({ type: 'error', message: 'Pesan server tidak valid' });
      }
    };
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 1500);
  }

  send(payload: Record<string, unknown>): void {
    const text = JSON.stringify(payload);
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(text);
    else this.queue.push(text);
  }

  create(name: string, config: RuleConfig): void {
    this.connect();
    this.send({ type: 'create', name, config });
  }

  join(code: string, name: string): void {
    this.connect();
    this.send({ type: 'join', code: code.trim().toUpperCase(), name });
  }

  move(index: number | null): void {
    this.send({ type: 'move', index });
  }

  chat(text: string): void {
    this.send({ type: 'chat', text });
  }

  resign(): void {
    this.send({ type: 'resign' });
  }

  rematch(): void {
    this.send({ type: 'rematch' });
  }

  reconnect(token: string): void {
    this.connect();
    this.send({ type: 'reconnect', token });
  }

  disconnect(): void {
    this.closedByUser = true;
    if (this.reconnectTimer !== null) window.clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    this.ws?.close();
    this.ws = null;
  }
}

export const SAFE_CHAT: string[] = [
  'Good game!',
  'Nice move',
  'Well played',
  'Terima kasih',
  'Permainan yang bagus',
  'Langkah yang menarik',
  'Lanjutkan!',
  'Selamat!',
  'Satu langkah lagi',
  'Siap',
];

export function validateChat(text: string): string | null {
  const trimmed = text.trim();
  return SAFE_CHAT.includes(trimmed) ? trimmed : null;
}

export function emptyOnlineState(): OnlineState {
  return {
    connected: false,
    roomCode: '',
    role: null,
    peers: { black: false, white: false },
    messages: [],
    error: '',
    reconnecting: false,
  };
}
