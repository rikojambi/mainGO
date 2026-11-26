import { useEffect, useRef } from 'react';
import { Board } from '../components/Board';
import { translate } from '../i18n';
import { useGameStore } from '../store/useGameStore';

function fmt(s: number) {
  const n = Math.max(0, Math.floor(s));
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
}

export function IFPGame() {
  const store = useGameStore();
  const { settings, setup, board, currentPlayer, captures, finished, result, lastMove, hints, clock, turnLocked, aiThinking } = store;
  const t = (k: string) => translate(settings.language, k);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (finished) return;
    const id = window.setInterval(() => useGameStore.getState().tick(1), 1000);
    return () => window.clearInterval(id);
  }, [finished]);

  const fullscreen = () => {
    if (!document.fullscreenElement) void rootRef.current?.requestFullscreen?.();
    else void document.exitFullscreen?.();
  };

  const isClassroom = setup.mode === 'ifp-classroom';

  return (
    <div ref={rootRef} className="fixed inset-0 z-50 flex flex-col overflow-auto" style={{ background: 'var(--bg)' }}>
      <header className="flex items-center gap-3 px-4 py-2 shrink-0">
        <button className="btn btn-ghost px-4" onClick={() => store.navigate('home')}>☰</button>
        <div className="flex-1 min-w-0">
          <div className="title text-xl text-[color:var(--gold)] truncate">{t('appName')} · {isClassroom ? t('classroom') : t('tournament')}</div>
          <div className="text-xs" style={{ color: 'var(--muted)' }}>
            {isClassroom ? t('students') : `${setup.size}×${setup.size} · ${setup.ruleset} · ${setup.komi} komi`}
          </div>
        </div>
        <button className="btn ifp-btn" onClick={fullscreen}>⛶ {t('fullscreen')}</button>
        <button className="btn btn-ghost ifp-btn" onClick={() => store.navigate('setup')}>↺ {t('newGame')}</button>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_260px] gap-3 px-3 pb-2 min-h-0">
        <section className="flex flex-col items-center justify-center min-h-0">
          <div className="w-full max-w-[min(100%,calc(100vh*1.3))] aspect-square">
            <Board
              board={board}
              size={setup.size}
              onPlace={(i) => store.place(i)}
              lastMove={lastMove}
              hints={hints.map((h) => h.index)}
              showCoordinates={false}
              animate={settings.animation}
              stoneStyle={settings.stoneStyle}
              disabled={finished || aiThinking || turnLocked}
              className="drop-shadow-2xl"
              label="Papan IFP besar"
            />
          </div>
        </section>

        <aside className="flex flex-col gap-2 min-h-0 overflow-auto no-scroll">
          <div className="panel p-4 text-center" style={{ outline: currentPlayer === 1 && !turnLocked ? '4px solid var(--accent)' : 'none' }}>
            <div className="text-4xl">⚫</div>
            <div className="text-xl font-black truncate">{setup.blackName}</div>
            <div className="font-mono text-2xl font-black tabular-nums">{fmt(clock.black)}</div>
            <div className="text-sm" style={{ color: 'var(--muted)' }}>{t('captures')}: {captures[1]}</div>
          </div>
          <div className="panel p-4 text-center" style={{ outline: currentPlayer === 2 && !turnLocked ? '4px solid var(--accent)' : 'none' }}>
            <div className="text-4xl">⚪</div>
            <div className="text-xl font-black truncate">{setup.whiteName}</div>
            <div className="font-mono text-2xl font-black tabular-nums">{fmt(clock.white)}</div>
            <div className="text-sm" style={{ color: 'var(--muted)' }}>{t('captures')}: {captures[2]}</div>
          </div>
          <div className="panel p-3 text-lg font-black text-center" style={{ color: 'var(--accent)' }}>
            {t('turn')}: {currentPlayer === 1 ? setup.blackName : setup.whiteName}
            {turnLocked && <div className="text-sm text-red-400">{t('lockTurn')}</div>}
          </div>
          {finished && result && (
            <div className="panel p-4 text-center">
              <div className="title text-2xl text-[color:var(--gold)]">{t('gameOver')}</div>
              <div className="font-black mt-2">{result.winner === 1 ? setup.blackName : result.winner === 2 ? setup.whiteName : 'Seri'}</div>
              <div className="text-sm" style={{ color: 'var(--muted)' }}>{result.black} : {result.white}</div>
            </div>
          )}
        </aside>
      </div>

      <footer className="shrink-0 grid grid-cols-3 sm:grid-cols-6 gap-2 p-3 border-t" style={{ borderColor: 'color-mix(in srgb, var(--text) 10%, transparent)' }}>
        <button className="btn ifp-btn" onClick={store.passMove} disabled={finished || turnLocked}>⏭ {t('pass')}</button>
        <button className="btn ifp-btn" onClick={store.undo} disabled={finished || store.cursor === 0 || Boolean(store.online.roomCode)}>↶ {t('undo')}</button>
        <button className="btn ifp-btn" onClick={store.computeHints} disabled={finished || turnLocked}>✦ {t('hint')}</button>
        {isClassroom && <button className="btn ifp-btn" onClick={store.toggleTurnLock}>{turnLocked ? '🔓 ' + t('unlockTurn') : '🔒 ' + t('lockTurn')}</button>}
        {isClassroom && <button className="btn btn-gold ifp-btn" onClick={store.computeHints}>👁 {t('showHint')}</button>}
        <button className="btn btn-danger ifp-btn" onClick={store.resign} disabled={finished}>🏳 {t('resign')}</button>
        <button className="btn btn-primary ifp-btn" onClick={() => store.finishGame()} disabled={finished}>✓ {t('finish')}</button>
      </footer>
    </div>
  );
}
