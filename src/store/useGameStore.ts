import { create } from 'zustand';
import { analyzeMove, getEngineMove, hints, reviewGame, type MoveCandidate } from '../ai';
import { Game, parseSgf, toSgf } from '../engine';
import type { Color, MoveRecord, ScoreResult } from '../engine';
import { evaluateAchievements } from '../data/achievements';
import { translate } from '../i18n';
import { OnlineClient, emptyOnlineState, type OnlineStatePayload, type ServerMessage } from '../services/online';
import { playCapture, playEnd, playStone, playUi } from '../services/sound';
import { dbDelete, dbGet, dbList, dbSet } from '../services/storage';
import { deserializeSnapshot, serializeSnapshot } from './snapshot';
import {
  defaultProfile, defaultSettings, defaultSetup, eloDelta, levelFromXp, ruleConfigFromSetup, todayKey,
  type ClockState, type Mode, type OnlineState, type Profile, type SavedGame, type Screen,
  type Settings, type Setup,
} from './model';

let aiTimer: number | null = null;
let toastTimer: number | null = null;

function cancelAi() {
  if (aiTimer !== null) window.clearTimeout(aiTimer);
  aiTimer = null;
}

function clockFrom(setup: Setup): ClockState {
  return {
    black: setup.time.mainSeconds,
    white: setup.time.mainSeconds,
    periods: { 1: setup.time.byoyomiSeconds * setup.time.periods, 2: setup.time.byoyomiSeconds * setup.time.periods },
    running: setup.time.type !== 'none',
  };
}

export interface ReviewData {
  analyses: Array<{ n: number; color: Color; quality: string; explanation: string }>;
  mistakes: number;
  averageScore: number;
  grade: string;
  recommendation: string;
}

interface GameStore {
  screen: Screen;
  setup: Setup;
  settings: Settings;
  profile: Profile;
  savedGames: SavedGame[];
  game: Game | null;
  board: Int8Array;
  moves: MoveRecord[];
  cursor: number;
  currentPlayer: Color;
  captures: { 1: number; 2: number };
  passes: number;
  finished: boolean;
  result?: ScoreResult;
  lastMove?: { index: number; color: Color };
  hints: MoveCandidate[];
  analysis?: ReturnType<typeof analyzeMove>;
  review?: ReviewData;
  overlays: { liberties: boolean; territory: boolean; groups: boolean };
  clock: ClockState;
  aiThinking: boolean;
  turnLocked: boolean;
  toast: { text: string; kind: 'info' | 'error' | 'success' } | null;
  loading: boolean;
  error: string;
  online: OnlineState;
  onlineClient: OnlineClient | null;
  hydrated: boolean;

  hydrate: () => Promise<void>;
  navigate: (screen: Screen) => void;
  updateSetup: (patch: Partial<Setup>) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  newGame: (patch?: Partial<Setup>) => void;
  startFromGame: (game: Game, mode?: Mode, names?: { black: string; white: string }) => void;
  place: (index: number) => void;
  passMove: () => void;
  undo: () => void;
  redo: () => void;
  gotoMove: (n: number) => void;
  resign: () => void;
  finishGame: (dead?: number[]) => void;
  computeHints: () => void;
  clearHints: () => void;
  analyzeLast: () => void;
  runReview: () => void;
  toggleOverlay: (key: keyof GameStore['overlays']) => void;
  toggleTurnLock: () => void;
  tick: (seconds?: number) => void;
  saveGame: () => Promise<void>;
  loadGame: (id: string) => Promise<void>;
  deleteGame: (id: string) => Promise<void>;
  importSgf: (text: string) => void;
  exportSgf: () => string;
  awardActivity: (kind: 'lesson' | 'puzzle', id: string, points: number) => void;
  connectOnline: () => void;
  disconnectOnline: () => void;
  createRoom: () => void;
  joinRoom: (code: string) => void;
  reconnectOnline: () => void;
  sendChat: (text: string) => void;
  sendRematch: () => void;
  setToast: (text: string, kind?: 'info' | 'error' | 'success') => void;
  clearToast: () => void;
  resetError: () => void;
}

const initial = {
  screen: 'home' as Screen,
  setup: defaultSetup,
  settings: defaultSettings,
  profile: defaultProfile,
  savedGames: [] as SavedGame[],
  game: null as Game | null,
  board: new Int8Array(81),
  moves: [] as MoveRecord[],
  cursor: 0,
  currentPlayer: 1 as Color,
  captures: { 1: 0, 2: 0 } as { 1: number; 2: number },
  passes: 0,
  finished: false,
  lastMove: undefined as GameStore['lastMove'],
  hints: [] as MoveCandidate[],
  overlays: { liberties: false, territory: false, groups: false },
  clock: clockFrom(defaultSetup),
  aiThinking: false,
  turnLocked: false,
  toast: null,
  loading: false,
  error: '',
  online: emptyOnlineState(),
  onlineClient: null as OnlineClient | null,
  hydrated: false,
};

export const useGameStore = create<GameStore>((set, get) => {
  const syncFromGame = (game: Game, extra: Partial<GameStore> = {}) => {
    const last = game.moves[game.cursor - 1];
    set({
      game,
      board: game.board(),
      moves: [...game.moves],
      cursor: game.cursor,
      currentPlayer: game.currentPlayer,
      captures: { ...game.captures },
      passes: game.passes,
      finished: game.finished,
      result: game.result,
      ...extra,
      lastMove: last && last.type === 'move' && last.index !== undefined ? { index: last.index, color: last.color } : undefined,
    });
  };

  const persist = (game: Game) => {
    if (!get().settings.autosave) return;
    const s = get();
    const record: SavedGame = {
      id: 'last',
      at: new Date().toISOString(),
      mode: s.setup.mode,
      names: { black: s.setup.blackName, white: s.setup.whiteName },
      snapshot: serializeSnapshot(game.snapshot()),
      result: game.result,
      durationSeconds: 0,
    };
    void dbSet('last', record);
  };

  const awardResult = (won: boolean, result?: ScoreResult) => {
    const s = get();
    const elo = s.profile.elo;
    const delta = won ? eloDelta(elo, Math.max(800, elo - 50)) : -eloDelta(Math.max(800, elo - 50), elo);
    const xpGain = 20 + (won ? 20 : 5) + (result ? 10 : 0);
    const today = todayKey();
    const profile: Profile = {
      ...s.profile,
      gamesPlayed: s.profile.gamesPlayed + 1,
      wins: s.profile.wins + (won ? 1 : 0),
      losses: s.profile.losses + (won ? 0 : 1),
      draws: s.profile.draws + (won || !result ? 0 : result.winner === null ? 1 : 0),
      elo: Math.max(100, elo + delta),
      xp: s.profile.xp + xpGain,
      level: levelFromXp(s.profile.xp + xpGain),
      dailyDate: today,
      dailyProgress: s.profile.dailyDate === today ? s.profile.dailyProgress + 1 : 1,
      lastGameAt: new Date().toISOString(),
    };
    const ctx = {
      profile,
      mode: s.setup.mode,
      won,
      boardSize: s.setup.size,
      aiLevel: s.setup.aiLevel,
    };
    const earned = evaluateAchievements(ctx);
    if (earned.length) {
      profile.badges = [...profile.badges, ...earned.map((a) => a.id)];
      profile.xp += earned.reduce((n, a) => n + a.xp, 0);
      profile.level = levelFromXp(profile.xp);
      get().setToast(`${translate(s.settings.language, 'badges')}: ${earned.map((a) => a.name).join(', ')}`, 'success');
    }
    set({ profile });
    void dbSet('profile', profile);
  };

  const scheduleAi = (delay = 420) => {
    cancelAi();
    const s = get();
    if (s.setup.mode !== 'computer' || !s.game || s.game.finished || s.game.currentPlayer !== 2) return;
    set({ aiThinking: true });
    aiTimer = window.setTimeout(async () => {
      const cur = get();
      if (!cur.game || cur.setup.mode !== 'computer' || cur.game.currentPlayer !== 2) {
        set({ aiThinking: false });
        return;
      }
      const index = await getEngineMove(cur.game, cur.setup.aiLevel, cur.settings.gtpUrl || cur.setup.gtpUrl);
      const latest = get();
      if (!latest.game || latest.game.currentPlayer !== 2 || latest.game.finished) {
        set({ aiThinking: false });
        return;
      }
      if (index === null) latest.game.pass();
      else latest.game.play(index);
      syncFromGame(latest.game, { aiThinking: false, hints: [], analysis: undefined });
      if (settingsSound()) index !== null ? playStone(2) : playUi();
      persist(latest.game);
      if (latest.game.finished) {
        const won = latest.result?.winner === 1;
        awardResult(won, latest.result);
        playEnd();
      }
    }, delay);
  };

  const settingsSound = () => get().settings.sound;

  const handleRemote = (payload: OnlineStatePayload) => {
    const s = get();
    if (!s.game) return;
    const replay = new Game(s.game.config);
    for (const m of payload.moves) {
      if (replay.finished) break;
      replay.play(m.index === undefined || m.index === null ? null : m.index);
    }
    syncFromGame(replay, { clock: payload.clocks ? { ...s.clock, black: payload.clocks[1] / 1000, white: payload.clocks[2] / 1000 } : s.clock });
  };

  const onServerMessage = (m: ServerMessage) => {
    const s = get();
    switch (m.type) {
      case 'room': {
        sessionStorage.setItem('mga-room-token', m.token);
        const g = new Game(m.config);
        set({
          online: { ...s.online, connected: true, roomCode: m.code, role: m.role, peers: m.state.peers, error: '' },
          setup: { ...s.setup, size: m.config.size, ruleset: m.config.ruleset, komi: m.config.komi, handicap: m.config.handicap, ruleVariant: m.config.koRule },
        });
        syncFromGame(g);
        handleRemote(m.state);
        get().setToast(`Room ${m.code}`, 'success');
        break;
      }
      case 'state':
        handleRemote(m.state);
        set({ online: { ...get().online, peers: m.state.peers } });
        break;
      case 'chat':
        set({ online: { ...get().online, messages: [...get().online.messages, { from: m.from, text: m.text, at: new Date().toISOString() }] } });
        break;
      case 'notice':
        get().setToast(m.text, 'info');
        break;
      case 'error':
        set({ online: { ...get().online, error: m.message } });
        get().setToast(m.message, 'error');
        break;
      case 'result': {
        const won = s.online.role === 'black' ? m.result.winner === 1 : m.result.winner === 2;
        awardResult(Boolean(won), m.result);
        break;
      }
    }
  };

  return {
    ...initial,

    hydrate: async () => {
      const [settings, profile, last, all] = await Promise.all([
        dbGet<Settings>('settings'), dbGet<Profile>('profile'), dbGet<SavedGame>('last'), dbList<SavedGame>('game:'),
      ]);
      set({
        settings: { ...defaultSettings, ...(settings ?? {}) },
        profile: { ...defaultProfile, ...(profile ?? {}) },
        savedGames: all.map((x) => x.value).sort((a, b) => b.at.localeCompare(a.at)),
        hydrated: true,
      });
      if (last) {
        const games = await dbList<SavedGame>('game:');
        if (!games.some((g) => g.value.id === last.id)) {
          set({ savedGames: [last, ...get().savedGames] });
        }
      }
    },

    navigate: (screen) => {
      cancelAi();
      set({ screen, error: '' });
      if (screen === 'home') get().disconnectOnline();
    },

    updateSetup: (patch) => set((s) => ({ setup: { ...s.setup, ...patch } })),

    updateSettings: (patch) => {
      const settings = { ...get().settings, ...patch };
      set({ settings });
      void dbSet('settings', settings);
    },

    newGame: (patch) => {
      cancelAi();
      const s = get();
      const setup = { ...s.setup, ...patch };
      const game = new Game(ruleConfigFromSetup(setup));
      set({
        setup, screen: 'game', hints: [], analysis: undefined, review: undefined, finished: false, result: undefined,
        clock: clockFrom(setup), aiThinking: false, turnLocked: false, overlays: { liberties: false, territory: false, groups: false },
      });
      syncFromGame(game);
      persist(game);
      if (setup.mode === 'online') get().onlineClient?.send({ type: 'create', name: setup.blackName, config: game.config, time: setup.time });
      if (setup.mode === 'computer') {
        playUi();
        scheduleAi(600);
      }
    },

    startFromGame: (game, mode, names) => {
      cancelAi();
      set({
        game: null, screen: 'game', hints: [], analysis: undefined, review: undefined, aiThinking: false,
        setup: { ...get().setup, ...(mode ? { mode } : {}), ...(names ?? {}) },
      });
      syncFromGame(game);
      if (mode === 'computer') scheduleAi(600);
    },

    place: (index) => {
      const s = get();
      if (!s.game) return;
      if (s.finished) {
        set({ toast: { text: translate(s.settings.language, 'gameOver'), kind: 'info' } });
        return;
      }
      if (s.online.roomCode) {
        if (s.online.role === null || (s.currentPlayer === 1 ? 'black' : 'white') !== s.online.role) {
          get().setToast(translate(s.settings.language, 'turn'), 'error');
          return;
        }
        s.onlineClient?.move(index);
        return;
      }
      if (s.turnLocked) {
        get().setToast(translate(s.settings.language, 'lockTurn'), 'error');
        return;
      }
      const check = s.game.isLegal(index);
      if (!check.ok) {
        const reasonKey = check.reason === 'ko' ? 'koBlocked' : check.reason === 'suicide' ? 'suicideBlocked' : 'occupied';
        get().setToast(translate(s.settings.language, reasonKey), 'error');
        return;
      }
      const captured = check.captured?.length ?? 0;
      s.game.play(index);
      const c = get().clock;
      const inc = s.setup.time.type === 'fischer' ? s.setup.time.increment : 0;
      syncFromGame(s.game, {
        hints: [], analysis: undefined,
        clock: { ...c, black: c.black + (s.currentPlayer === 1 ? inc : 0), white: c.white + (s.currentPlayer === 2 ? inc : 0) },
      });
      if (s.settings.sound) {
        playStone(s.currentPlayer);
        if (captured) playCapture(captured);
      }
      persist(s.game);
      if (s.game.finished) {
        awardResult(s.game.result?.winner === 1, s.game.result);
        if (s.settings.sound) playEnd();
      } else scheduleAi();
    },

    passMove: () => {
      const s = get();
      if (!s.game || s.finished) return;
      if (s.online.roomCode) {
        s.onlineClient?.move(null);
        return;
      }
      s.game.pass();
      syncFromGame(s.game, { hints: [], analysis: undefined });
      if (s.settings.sound) playUi();
      persist(s.game);
      if (s.game.finished) {
        awardResult(s.game.result?.winner === 1, s.game.result);
        playEnd();
      } else scheduleAi();
    },

    undo: () => {
      const s = get();
      if (!s.game || s.online.roomCode) return;
      const steps = s.setup.mode === 'computer' ? Math.min(2, s.game.cursor) : 1;
      for (let i = 0; i < steps; i++) s.game.undo();
      syncFromGame(s.game, { finished: false, result: undefined, review: undefined, hints: [], analysis: undefined });
      persist(s.game);
    },

    redo: () => {
      const s = get();
      if (!s.game || !s.game.redo()) return;
      syncFromGame(s.game, { hints: [], analysis: undefined });
      persist(s.game);
    },

    gotoMove: (n) => {
      const s = get();
      if (!s.game || !s.game.goto(n)) return;
      syncFromGame(s.game, { hints: [], analysis: undefined });
    },

    resign: () => {
      const s = get();
      if (!s.game) return;
      if (s.online.roomCode) {
        s.onlineClient?.resign();
        return;
      }
      s.game.resign(s.game.currentPlayer);
      syncFromGame(s.game);
      awardResult(false, s.game.result);
      persist(s.game);
    },

    finishGame: (dead) => {
      const s = get();
      if (!s.game || s.finished) return;
      const result = s.game.finish(dead);
      syncFromGame(s.game, { result });
      awardResult(result.winner === 1, result);
      persist(s.game);
    },

    computeHints: () => {
      const s = get();
      if (!s.game || s.finished) return;
      set({ hints: hints(s.game, s.settings.hintCount), analysis: undefined });
    },

    clearHints: () => set({ hints: [] }),

    analyzeLast: () => {
      const s = get();
      if (!s.game || !s.lastMove) return;
      set({ analysis: analyzeMove(s.game, s.lastMove.index, s.lastMove.color) });
      get().computeHints();
    },

    runReview: () => {
      const s = get();
      if (!s.game) return;
      const r = reviewGame(s.game, 1);
      set({ review: r as ReviewData });
      if (r.averageScore >= 90) {
        const profile = { ...get().profile };
        if (!profile.badges.includes('perfect')) {
          profile.badges.push('perfect');
          profile.xp += 50;
          profile.level = levelFromXp(profile.xp);
          set({ profile });
          void dbSet('profile', profile);
        }
      }
    },

    toggleOverlay: (key) => set((s) => ({ overlays: { ...s.overlays, [key]: !s.overlays[key] } })),

    toggleTurnLock: () => set((s) => ({ turnLocked: !s.turnLocked })),

    tick: (seconds = 1) => {
      const s = get();
      if (!s.game || s.finished || !s.clock.running || s.online.roomCode) return;
      const who = s.currentPlayer;
      const remaining = Math.max(0, s.clock[who === 1 ? 'black' : 'white'] - seconds);
      const clock = { ...s.clock, [who === 1 ? 'black' : 'white']: remaining } as ClockState;
      if (remaining <= 0) {
        s.game.resign(who);
        syncFromGame(s.game, { clock });
        get().setToast(translate(s.settings.language, 'gameOver'), 'error');
        awardResult(false, s.game.result);
        return;
      }
      set({ clock });
    },

    saveGame: async () => {
      const s = get();
      if (!s.game) return;
      const record: SavedGame = {
        id: `${Date.now()}`,
        at: new Date().toISOString(),
        mode: s.setup.mode,
        names: { black: s.setup.blackName, white: s.setup.whiteName },
        snapshot: serializeSnapshot(s.game.snapshot()),
        result: s.game.result,
        durationSeconds: 0,
      };
      await dbSet(`game:${record.id}`, record);
      set({ savedGames: [record, ...s.savedGames] });
      get().setToast(translate(s.settings.language, 'save'), 'success');
    },

    loadGame: async (id) => {
      const list = await dbList<SavedGame>('game:');
      const record = list.find((x) => x.key === id)?.value ?? get().savedGames.find((g) => g.id === id);
      if (!record) {
        get().setToast(translate(get().settings.language, 'error'), 'error');
        return;
      }
      cancelAi();
      const game = Game.fromSnapshot(deserializeSnapshot(record.snapshot));
      set({ setup: { ...get().setup, mode: record.mode, blackName: record.names.black, whiteName: record.names.white } });
      get().startFromGame(game, record.mode, record.names);
    },

    deleteGame: async (id) => {
      await dbDelete(`game:${id}`);
      set((s) => ({ savedGames: s.savedGames.filter((g) => g.id !== id) }));
    },

    importSgf: (text) => {
      try {
        const { game, meta } = parseSgf(text);
        get().startFromGame(game, 'local', { black: meta.black ?? 'Hitam', white: meta.white ?? 'Putih' });
        get().setToast('SGF berhasil diimpor', 'success');
      } catch (e) {
        set({ error: e instanceof Error ? e.message : 'SGF tidak valid' });
      }
    },

    exportSgf: () => {
      const s = get();
      if (!s.game) return '';
      return toSgf(s.game.snapshot(), { black: s.setup.blackName, white: s.setup.whiteName, event: 'MODERN GO ARENA' });
    },

    awardActivity: (kind, id, points) => {
      const s = get();
      const badge = `${kind}-${id}`;
      const xp = points + (s.profile.badges.includes(badge) ? 0 : 10);
      const profile: Profile = {
        ...s.profile,
        xp: s.profile.xp + xp,
        level: levelFromXp(s.profile.xp + xp),
        badges: s.profile.badges.includes(badge) ? s.profile.badges : [...s.profile.badges, badge],
        dailyDate: todayKey(),
        dailyProgress: s.profile.dailyDate === todayKey() ? s.profile.dailyProgress + 1 : 1,
      };
      const earned = evaluateAchievements({ profile, ...(kind === 'lesson' ? { lessonDone: true } : { puzzleSolved: true }) });
      if (earned.length) {
        profile.badges.push(...earned.map((a) => a.id));
        profile.xp += earned.reduce((n, a) => n + a.xp, 0);
        profile.level = levelFromXp(profile.xp);
      }
      set({ profile });
      void dbSet('profile', profile);
      void dbSet('xp:progress', xp);
    },

    connectOnline: () => {
      const s = get();
      if (s.onlineClient) {
        s.onlineClient.disconnect();
      }
      const client = new OnlineClient({
        onMessage: onServerMessage,
        onConnection: (connected, reconnecting) => set((cur) => ({ online: { ...cur.online, connected, reconnecting } })),
      });
      client.connect();
      set({ onlineClient: client });
    },

    disconnectOnline: () => {
      get().onlineClient?.disconnect();
      set({ onlineClient: null, online: emptyOnlineState() });
    },

    createRoom: () => {
      get().connectOnline();
      window.setTimeout(() => get().onlineClient?.create(get().setup.blackName, ruleConfigFromSetup(get().setup)), 150);
    },

    joinRoom: (code) => {
      if (!/^[A-Z2-9]{6}$/.test(code.trim().toUpperCase())) {
        get().setToast(translate(get().settings.language, 'roomCode') + ': ABC123', 'error');
        return;
      }
      get().connectOnline();
      window.setTimeout(() => get().onlineClient?.join(code, get().setup.blackName), 150);
    },

    reconnectOnline: () => {
      const token = sessionStorage.getItem('mga-room-token');
      if (!token) {
        get().setToast(translate(get().settings.language, 'noResume'), 'error');
        return;
      }
      get().connectOnline();
      window.setTimeout(() => get().onlineClient?.reconnect(token), 150);
    },

    sendChat: (text) => get().onlineClient?.chat(text),
    sendRematch: () => get().onlineClient?.rematch(),

    setToast: (text, kind = 'info') => {
      if (toastTimer !== null) window.clearTimeout(toastTimer);
      set({ toast: { text, kind } });
      toastTimer = window.setTimeout(() => set({ toast: null }), 3200);
    },
    clearToast: () => set({ toast: null }),
    resetError: () => set({ error: '' }),
  };
});
