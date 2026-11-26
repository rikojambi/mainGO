import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';
import { Game } from '../src/engine/game';
import type { BoardSize, Color, RuleConfig } from '../src/engine/types';

type Client = { ws: WebSocket; token: string; name: string; role: Color };
type Room = {
  code: string;
  game: Game;
  clients: Map<Color, Client>;
  lastTick: number;
  clocks: { 1: number; 2: number };
  time: { type: string; mainSeconds: number; increment: number; byoyomiSeconds: number; periods: number };
};

const PORT = Number(process.env.PORT ?? 8787);
const rooms = new Map<string, Room>();
const server = createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size }));
  } else {
    res.writeHead(404);
    res.end();
  }
});
const wss = new WebSocketServer({ server, path: '/ws' });

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function roomCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) out += ALPHABET[randomBytes(1)[0] % ALPHABET.length];
  return rooms.has(out) ? roomCode() : out;
}
const token = () => randomBytes(12).toString('hex');

function send(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
}

function serialize(room: Room) {
  const game = room.game;
  return {
    board: Array.from(game.board()),
    moves: game.moves.map((m) => ({ n: m.n, type: m.type, color: m.color, index: m.index })),
    currentPlayer: game.currentPlayer,
    captures: game.captures,
    passes: game.passes,
    finished: game.finished,
    result: game.result,
    peers: { black: room.clients.has(1), white: room.clients.has(2) },
    clocks: { ...room.clocks },
  };
}

function broadcast(room: Room, extra: Record<string, unknown> = {}): void {
  for (const c of room.clients.values()) send(c.ws, { type: 'state', state: serialize(room), ...extra });
}

function validConfig(input: unknown): RuleConfig {
  const c = (input ?? {}) as Partial<RuleConfig>;
  if (![9, 13, 19].includes(c.size as BoardSize)) throw new Error('Ukuran papan tidak valid');
  if (!Number.isFinite(c.komi!) || Math.abs(c.komi!) > 100) throw new Error('Komi tidak valid');
  if (!Number.isInteger(c.handicap) || c.handicap! < 0 || c.handicap! > 9) throw new Error('Handicap tidak valid');
  return {
    size: c.size as BoardSize,
    ruleset: c.ruleset === 'chinese' ? 'chinese' : 'japanese',
    komi: Number(c.komi),
    handicap: Number(c.handicap),
    suicideAllowed: Boolean(c.suicideAllowed),
    koRule: c.koRule === 'positional' || c.koRule === 'situational' ? c.koRule : 'simple',
    scoring: c.ruleset === 'chinese' ? 'area' : 'territory',
  };
}

function reasonText(reason: string): string {
  return { occupied: 'Tempat ini sudah terisi', suicide: 'Langkah bunuh diri tidak diperbolehkan', ko: 'Aturan ko melarang langkah ini', finished: 'Permainan sudah selesai', invalid: 'Langkah tidak valid' }[reason] ?? 'Langkah tidak valid';
}

function findByWs(ws: WebSocket): { room: Room; client: Client } | null {
  for (const room of rooms.values()) {
    for (const client of room.clients.values()) if (client.ws === ws) return { room, client };
  }
  return null;
}

function findByToken(t: string): { room: Room; client: Client } | null {
  for (const room of rooms.values()) {
    for (const client of room.clients.values()) if (client.token === t) return { room, client };
  }
  return null;
}

function attach(room: Room, ws: WebSocket, name: string, role: Color, t?: string): Client {
  const client: Client = { ws, token: t ?? token(), name, role };
  room.clients.set(role, client);
  send(ws, { type: 'room', code: room.code, token: client.token, role: role === 1 ? 'black' : 'white', config: room.game.config, state: serialize(room) });
  broadcast(room);
  return client;
}

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(String(raw)) as Record<string, unknown>;
    } catch {
      return send(ws, { type: 'error', message: 'Format pesan tidak valid' });
    }

    try {
      switch (msg.type) {
        case 'create': {
          const config = validConfig(msg.config);
          const code = roomCode();
          const time: Room['time'] = (msg.time as Room['time']) ?? { type: 'fischer', mainSeconds: 600, increment: 5, byoyomiSeconds: 30, periods: 3 };
          const room: Room = {
            code,
            game: new Game(config),
            clients: new Map(),
            lastTick: Date.now(),
            clocks: { 1: time.mainSeconds * 1000, 2: time.mainSeconds * 1000 },
            time,
          };
          rooms.set(code, room);
          attach(room, ws, String(msg.name ?? 'Pemain').slice(0, 24), 1);
          break;
        }
        case 'join': {
          const code = String(msg.code ?? '').trim().toUpperCase();
          if (!/^[A-Z2-9]{6}$/.test(code)) return send(ws, { type: 'error', message: 'Kode room tidak valid' });
          const room = rooms.get(code);
          if (!room) return send(ws, { type: 'error', message: 'Room tidak ditemukan' });
          const role: Color = room.clients.has(2) ? 1 : 2;
          if (room.clients.has(role)) return send(ws, { type: 'error', message: 'Room sudah penuh' });
          attach(room, ws, String(msg.name ?? 'Pemain').slice(0, 24), role);
          break;
        }
        case 'reconnect': {
          const found = findByToken(String(msg.token ?? ''));
          if (!found) return send(ws, { type: 'error', message: 'Sesi tidak ditemukan' });
          found.client.ws.close();
          found.client.ws = ws;
          send(ws, { type: 'room', code: found.room.code, token: found.client.token, role: found.client.role === 1 ? 'black' : 'white', config: found.room.game.config, state: serialize(found.room) });
          send(ws, { type: 'notice', text: 'Koneksi kembali tersambung' });
          break;
        }
        default:
          break;
      }

      const found = findByWs(ws);
      if (!found) return;
      const { room, client } = found;
      switch (msg.type) {
        case 'move': {
          if (room.game.finished) return send(ws, { type: 'error', message: 'Permainan sudah selesai' });
          if (room.game.currentPlayer !== client.role) return send(ws, { type: 'error', message: 'Bukan giliran Anda' });
          const index = msg.index === null || msg.index === undefined ? null : Number(msg.index);
          if (index !== null && (!Number.isInteger(index) || index < 0 || index >= room.game.size ** 2)) {
            return send(ws, { type: 'error', message: 'Koordinat tidak valid' });
          }
          if (index !== null) {
            const check = room.game.isLegal(index, client.role);
            if (!check.ok) return send(ws, { type: 'error', message: reasonText(check.reason ?? 'invalid') });
          }
          tickClock(room);
          const r = room.game.play(index);
          if (!r.ok) return send(ws, { type: 'error', message: reasonText(r.reason ?? 'invalid') });
          if (room.time.type === 'fischer' && index !== null) room.clocks[client.role] += room.time.increment * 1000;
          tickClock(room);
          broadcast(room);
          if (room.game.finished) {
            for (const c of room.clients.values()) send(c.ws, { type: 'result', result: room.game.result });
          }
          break;
        }
        case 'chat': {
          const allowed = [
            'Good game!', 'Nice move', 'Well played', 'Terima kasih', 'Permainan yang bagus',
            'Langkah yang menarik', 'Lanjutkan!', 'Selamat!', 'Satu langkah lagi', 'Siap',
          ];
          const text = String(msg.text ?? '').trim();
          if (!allowed.includes(text)) return send(ws, { type: 'error', message: 'Pesan tidak diizinkan' });
          for (const c of room.clients.values()) send(c.ws, { type: 'chat', from: client.name, text });
          break;
        }
        case 'resign': {
          room.game.resign(client.role);
          broadcast(room, { type: 'result', result: room.game.result });
          break;
        }
        case 'rematch': {
          room.game = new Game(room.game.config);
          room.clocks = { 1: room.time.mainSeconds * 1000, 2: room.time.mainSeconds * 1000 };
          room.lastTick = Date.now();
          broadcast(room, { type: 'notice', text: 'Pertandingan ulang dimulai' });
          break;
        }
        default:
          break;
      }
    } catch (e) {
      send(ws, { type: 'error', message: e instanceof Error ? e.message : 'Kesalahan server' });
    }
  });

  ws.on('close', () => {
    const found = findByWs(ws);
    if (found) broadcast(found.room);
  });
});

function tickClock(room: Room): void {
  const now = Date.now();
  const elapsed = now - room.lastTick;
  room.lastTick = now;
  if (room.time.type === 'none' || room.game.finished) return;
  room.clocks[room.game.currentPlayer] = Math.max(0, room.clocks[room.game.currentPlayer] - elapsed);
  if (room.clocks[room.game.currentPlayer] <= 0) room.game.resign(room.game.currentPlayer);
}

setInterval(() => {
  for (const room of rooms.values()) {
    if (room.game.finished || room.clients.size === 0) continue;
    tickClock(room);
    broadcast(room);
  }
}, 2000).unref();

server.listen(PORT, () => console.log(`[Modern Go Arena] WebSocket room server on :${PORT}`));
