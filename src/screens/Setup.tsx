import { useState, type ReactNode } from 'react';
import { AI_LABELS, type AiLevel } from '../ai';
import { PageTitle } from '../components/Shell';
import { translate } from '../i18n';
import type { BoardSize, KoRule, RuleSet } from '../engine';
import type { Mode } from '../store/model';
import { useGameStore } from '../store/useGameStore';

const modes: Array<{ key: Mode; icon: string; label: string }> = [
  { key: 'computer', icon: '🤖', label: 'playComputer' },
  { key: 'local', icon: '⚔️', label: 'localMultiplayer' },
  { key: 'online', icon: '🌐', label: 'onlineMultiplayer' },
  { key: 'ifp-classroom', icon: '🏫', label: 'classroom' },
  { key: 'ifp-tournament', icon: '🖥️', label: 'tournament' },
];

function Option({ active, onClick, children, big = false }: { active: boolean; onClick: () => void; children: ReactNode; big?: boolean }) {
  return (
    <button onClick={onClick} className={`${big ? 'min-h-[72px] text-base' : 'min-h-[48px]'} rounded-xl px-4 font-bold transition active:scale-95 border`} style={{
      background: active ? 'color-mix(in srgb, var(--accent) 22%, var(--panel-2))' : 'var(--panel-2)',
      borderColor: active ? 'var(--accent)' : 'color-mix(in srgb, var(--text) 10%, transparent)',
      color: active ? 'var(--accent)' : 'var(--text)',
    }}>
      {children}
    </button>
  );
}

export function Setup() {
  const tState = useGameStore((s) => s);
  const { setup, settings, online } = tState;
  const t = (k: string) => translate(settings.language, k);
  const [code, setCode] = useState(setup.roomCode);
  const [error, setError] = useState('');

  const start = () => {
    setError('');
    if (setup.mode === 'online') {
      tState.navigate('game');
      tState.createRoom();
      return;
    }
    tState.newGame();
  };

  const join = () => {
    setError('');
    if (!/^[A-Z2-9]{6}$/.test(code.trim().toUpperCase())) {
      setError('Kode room harus 6 karakter (A–Z tanpa I/O, 2–9)');
      return;
    }
    tState.updateSetup({ roomCode: code.toUpperCase() });
    tState.navigate('game');
    tState.joinRoom(code);
  };

  return (
    <div className="lg:pl-16 fade-in max-w-6xl">
      <PageTitle title={t('setup')} subtitle="Sesuaikan semua aturan sebelum pertandingan dimulai." action={<button className="btn" onClick={() => tState.navigate('home')}>← {t('back')}</button>} />

      <section className="panel p-5 mb-4">
        <h2 className="font-black mb-3 text-lg">Mode Permainan</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          {modes.map((m) => <Option key={m.key} active={setup.mode === m.key} onClick={() => tState.updateSetup({ mode: m.key })} big>
            <span className="block text-2xl">{m.icon}</span>{t(m.label)}
          </Option>)}
        </div>
        {setup.mode === 'ifp-classroom' && <p className="mt-3 text-sm" style={{ color: 'var(--muted)' }}>{t('students')} Tombol kunci giliran dan petunjuk tersedia di layar pertandingan.</p>}
        {setup.mode.startsWith('ifp') && (
          <p className="mt-2 text-xs font-bold text-[color:var(--gold)]">Mode IFP: tombol besar, papan maksimal, navigasi tanpa mouse.</p>
        )}
      </section>

      <div className="grid md:grid-cols-2 gap-4">
        <section className="panel p-5">
          <h2 className="font-black mb-3 text-lg">{t('boardSize')}</h2>
          <div className="grid grid-cols-3 gap-2">
            {([9, 13, 19] as BoardSize[]).map((n) => <Option key={n} active={setup.size === n} onClick={() => tState.updateSetup({ size: n, komi: n === 19 ? 6.5 : 6.5 })}>{n}×{n}</Option>)}
          </div>
          <h2 className="font-black mb-3 mt-6 text-lg">{t('rules')}</h2>
          <div className="grid grid-cols-2 gap-2">
            {(['japanese', 'chinese'] as RuleSet[]).map((r) => <Option key={r} active={setup.ruleset === r} onClick={() => tState.updateSetup({ ruleset: r, komi: r === 'chinese' ? 7.5 : 6.5 })}>{r === 'japanese' ? 'Jepang' : 'Tiongkok'}</Option>)}
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {(['simple', 'positional'] as KoRule[]).map((k) => <Option key={k} active={setup.ruleVariant === k} onClick={() => tState.updateSetup({ ruleVariant: k })}>{k === 'simple' ? 'Ko sederhana' : 'Superko'}</Option>)}
          </div>
          <label className="label mt-4">{t('komi')}: {setup.komi}</label>
          <input className="w-full accent-[color:var(--accent)]" type="range" min="0" max="15" step="0.5" value={setup.komi} onChange={(e) => tState.updateSetup({ komi: Number(e.target.value) })} />
          <label className="label mt-3">{t('handicap')}</label>
          <div className="grid grid-cols-5 gap-2">
            {[0, 2, 3, 4, 5, 6, 7, 8, 9, 1].map((n) => <Option key={n} active={setup.handicap === n} onClick={() => tState.updateSetup({ handicap: n })}>{n === 0 ? '—' : n}</Option>)}
          </div>
        </section>

        <section className="panel p-5">
          {setup.mode === 'computer' && (
            <>
              <h2 className="font-black mb-3 text-lg">{t('aiLevel')}</h2>
              <div className="grid grid-cols-1 gap-2">
                {(Object.keys(AI_LABELS) as unknown as AiLevel[]).map((key) => (
                  <Option key={key} active={setup.aiLevel === Number(key)} onClick={() => tState.updateSetup({ aiLevel: Number(key) as AiLevel })}>
                    <span className="flex justify-between gap-3"><b>{AI_LABELS[Number(key) as AiLevel].name}</b></span>
                    <span className="block text-xs font-normal mt-0.5" style={{ color: 'var(--muted)' }}>{AI_LABELS[Number(key) as AiLevel].description}</span>
                  </Option>
                ))}
              </div>
            </>
          )}
          {setup.mode !== 'computer' && (
            <>
              <h2 className="font-black mb-3 text-lg">Nama Pemain</h2>
              <label className="label">⚫ {t('black')}</label>
              <input className="input mb-3" value={setup.blackName} onChange={(e) => tState.updateSetup({ blackName: e.target.value.slice(0, 24) })} />
              <label className="label">⚪ {t('white')}</label>
              <input className="input" value={setup.whiteName} onChange={(e) => tState.updateSetup({ whiteName: e.target.value.slice(0, 24) })} />
            </>
          )}
          {setup.mode === 'online' && (
            <div className="mt-5 border-t pt-4" style={{ borderColor: 'color-mix(in srgb, var(--text) 10%, transparent)' }}>
              <h2 className="font-black mb-3 text-lg">{t('onlineMultiplayer')}</h2>
              <p className="text-xs mb-3" style={{ color: 'var(--muted)' }}>Buat room lalu bagikan kode, atau masukkan kode teman Anda.</p>
              <div className="flex gap-2">
                <input className="input uppercase tracking-widest" placeholder="ABC123" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
                <button className="btn btn-primary whitespace-nowrap" onClick={join}>{t('joinRoom')}</button>
              </div>
              {online.error && <p className="text-red-400 text-xs mt-2">{online.error}</p>}
              <p className="text-xs mt-3" style={{ color: 'var(--muted)' }}>Status: {online.connected ? t('connected') : t('disconnected')}</p>
            </div>
          )}
          {setup.mode === 'computer' && (
            <div className="mt-5">
              <h2 className="font-black mb-2 text-lg">{t('gtpEngine')}</h2>
              <input className="input" placeholder="ws://localhost:8790" value={setup.gtpUrl} onChange={(e) => tState.updateSetup({ gtpUrl: e.target.value })} />
            </div>
          )}
        </section>
      </div>

      <section className="panel p-5 mt-4">
        <h2 className="font-black mb-3 text-lg">{t('timeControl')}</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="label">{t('none')}</label>
            <Option active={setup.time.type === 'none'} onClick={() => tState.updateSetup({ time: { ...setup.time, type: 'none' } })}>Tanpa timer</Option>
          </div>
          <div>
            <label className="label">{t('fischer')}</label>
            <Option active={setup.time.type === 'fischer'} onClick={() => tState.updateSetup({ time: { ...setup.time, type: 'fischer' } })}>Menit + inkrement</Option>
          </div>
          <div>
            <label className="label">{t('byoyomi')}</label>
            <Option active={setup.time.type === 'byoyomi'} onClick={() => tState.updateSetup({ time: { ...setup.time, type: 'byoyomi' } })}>Byo-yomi</Option>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          {[
            { key: 'mainSeconds' as const, label: 'Waktu utama (menit)', value: Math.round(setup.time.mainSeconds / 60), min: 1, max: 120, scale: 60 },
            { key: 'increment' as const, label: 'Inkrement (detik)', value: setup.time.increment, min: 0, max: 60, scale: 1 },
            { key: 'byoyomiSeconds' as const, label: 'Byo-yomi (detik)', value: setup.time.byoyomiSeconds, min: 5, max: 120, scale: 1 },
            { key: 'periods' as const, label: 'Periode', value: setup.time.periods, min: 1, max: 10, scale: 1 },
          ].map((f) => (
            <div key={f.key}>
              <label className="label">{f.label}: {f.value}</label>
              <input type="range" className="w-full accent-[color:var(--accent)]" min={f.min} max={f.max} value={f.value} onChange={(e) => tState.updateSetup({ time: { ...setup.time, [f.key]: Number(e.target.value) * f.scale } })} />
            </div>
          ))}
        </div>
      </section>

      {error && <p className="mt-4 text-red-400 font-semibold">{error}</p>}
      <div className="mt-6 flex justify-end">
        <button className="btn btn-primary text-lg px-8 min-h-[60px]" onClick={start}>{setup.mode === 'online' ? t('createRoom') : t('start')} →</button>
      </div>
    </div>
  );
}
