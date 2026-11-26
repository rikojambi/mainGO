import { useEffect, useMemo, useRef, useState } from 'react';
import { Board, groupIndices, libertyPoints } from '../components/Board';
import { Loading, PageTitle } from '../components/Shell';
import { guessDeadStones } from '../engine/scoring';
import { translate } from '../i18n';
import { downloadSvgAsPng, downloadText, shareText } from '../services/share';
import { SAFE_CHAT } from '../services/online';
import { useGameStore } from '../store/useGameStore';
import type { Color } from '../engine';
import { IFPGame } from './IFPGame';

function fmt(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function PlayerCard({ color, name, active, time, captures, online }: { color: Color; name: string; active: boolean; time: number; captures: number; online?: boolean }) {
  const lang = useGameStore((s) => s.settings.language);
  return (
    <div className="panel p-3 flex items-center gap-3" style={{ outline: active ? '2px solid var(--accent)' : 'none' }}>
      <div className={`rounded-full shrink-0 ${color === 1 ? 'bg-black' : 'bg-white'} border border-white/30 shadow-lg`} style={{ width: 42, height: 42, background: color === 1 ? 'radial-gradient(circle at 35% 30%, #555, #000)' : 'radial-gradient(circle at 35% 30%, #fff, #bbb)' }} />
      <div className="flex-1 min-w-0">
        <div className="font-black truncate">{name}</div>
        <div className="text-xs" style={{ color: 'var(--muted)' }}>{color === 1 ? translate(lang, 'black') : translate(lang, 'white')}{online !== undefined ? ` · ${online ? '●' : '○'}` : ''}</div>
      </div>
      <div className="text-right">
        <div className="font-mono text-lg font-black tabular-nums">{fmt(time)}</div>
        <div className="text-[11px]" style={{ color: 'var(--muted)' }}>{translate(lang, 'captures')} {captures}</div>
      </div>
    </div>
  );
}

export function Game() {
  const store = useGameStore();
  const {
    settings, setup, board, moves, cursor, currentPlayer, captures, finished, result, lastMove,
    hints, analysis, overlays, clock, aiThinking, online, loading,
  } = store;
  const t = (k: string) => translate(settings.language, k);
  const svgRef = useRef<SVGSVGElement>(null);
  const [deadMode, setDeadMode] = useState(false);
  const [dead, setDead] = useState<number[]>([]);
  const [showPanel, setShowPanel] = useState<'history' | 'hints' | 'analysis' | null>('history');

  useEffect(() => {
    if (store.screen !== 'game' || finished) return;
    const id = window.setInterval(() => useGameStore.getState().tick(1), 1000);
    return () => window.clearInterval(id);
  }, [store.screen, finished]);

  useEffect(() => {
    if (finished && !store.review) store.runReview();
  }, [finished, store.review, store]);

  const legal = useMemo(() => (overlays.liberties && store.game ? store.game.legalMoves(currentPlayer) : []), [overlays.liberties, store.game, board, currentPlayer]);
  const territory = useMemo(() => (overlays.territory ? result?.territoryMap : undefined), [overlays.territory, result]);
  const group = useMemo(() => (overlays.groups && lastMove && store.game ? groupIndices(board, setup.size, lastMove.index) : []), [overlays.groups, lastMove, store.game, board, setup.size]);
  const liberties = useMemo(() => (overlays.groups && lastMove && store.game ? libertyPoints(board, setup.size, lastMove.index) : []), [overlays.groups, lastMove, store.game, board, setup.size]);

  if (setup.mode.startsWith('ifp')) return <IFPGame />;

  if (!store.game && !loading) {
    return (
      <div className="lg:pl-16">
        <PageTitle title={t('gameOver')} />
        <div className="panel p-8 text-center">
          <p className="mb-4" style={{ color: 'var(--muted)' }}>Belum ada pertandingan aktif.</p>
          <button className="btn btn-primary" onClick={() => store.navigate('setup')}>{t('newGame')}</button>
        </div>
      </div>
    );
  }

  const handleBoard = (index: number) => {
    if (deadMode) {
      if (board[index] === 0) return;
      setDead((d) => d.includes(index) ? d.filter((x) => x !== index) : [...d, index]);
      return;
    }
    store.place(index);
  };

  const finish = () => {
    store.finishGame(dead.length ? dead : guessDeadStones(board, store.game!.config));
    setDeadMode(false);
  };

  const resultText = result ? (result.winner === null ? 'Seri' : `${result.winner === 1 ? setup.blackName : setup.whiteName} menang ${result.margin === 999 ? '(resign)' : `+${result.margin.toFixed(1)}`}`) : '';

  return (
    <div className="lg:pl-16 fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <button className="btn btn-ghost px-3" onClick={() => store.navigate('home')}>☰ <span className="hidden sm:inline">{t('menu')}</span></button>
          <span className="chip">{setup.size}×{setup.size} · {setup.ruleset === 'japanese' ? 'Jepang' : 'Tiongkok'} · {setup.komi} komi</span>
          {setup.mode === 'computer' && <span className="chip">AI lv{setup.aiLevel}</span>}
          {online.connected && <span className="chip">Room {online.roomCode}</span>}
        </div>
        <div className="flex items-center gap-2 text-lg font-black">
          <span className="text-2xl">{currentPlayer === 1 ? '⚫' : '⚪'}</span>
          <span>{t('turn')}: {currentPlayer === 1 ? setup.blackName : setup.whiteName}</span>
          {aiThinking && <span className="text-xs text-[color:var(--accent)] pulse">{t('thinking')}</span>}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[280px_minmax(0,1fr)_320px] gap-3 items-start">
        <aside className="space-y-3 order-2 xl:order-1">
          <PlayerCard color={1} name={setup.blackName} active={currentPlayer === 1 && !finished} time={clock.black} captures={captures[1]} online={online.connected ? online.peers.black : undefined} />
          <PlayerCard color={2} name={setup.whiteName} active={currentPlayer === 2 && !finished} time={clock.white} captures={captures[2]} online={online.connected ? online.peers.white : undefined} />
          <div className="panel p-3">
            <div className="grid grid-cols-2 gap-2">
              <button className="btn" onClick={store.passMove} disabled={finished || deadMode}>⏭ {t('pass')}</button>
              <button className="btn" onClick={store.undo} disabled={!store.game || cursor === 0 || Boolean(online.roomCode)}>↶ {t('undo')}</button>
              <button className="btn" onClick={store.redo} disabled={cursor >= moves.length || Boolean(online.roomCode)}>↷ {t('redo')}</button>
              <button className="btn" onClick={store.computeHints} disabled={finished}>✦ {t('hint')}</button>
              <button className="btn" onClick={store.analyzeLast} disabled={!lastMove || finished || Boolean(online.roomCode)}>◎ {t('quality')}</button>
              <button className="btn btn-danger" onClick={store.resign} disabled={finished}>🏳 {t('resign')}</button>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {([['liberties', '○', t('showLiberties')], ['territory', '▦', t('showTerritory')], ['groups', '◉', t('showGroups')]] as const).map(([key, icon, label]) => (
                <button key={key} className="btn btn-ghost text-xs flex-col gap-0" style={overlays[key] ? { color: 'var(--accent)', borderColor: 'var(--accent)' } : undefined} onClick={() => store.toggleOverlay(key)}>
                  <span className="text-lg">{icon}</span>{label}
                </button>
              ))}
            </div>
          </div>
          {online.connected && (
            <div className="panel p-3">
              <div className="font-black mb-2">{t('chat')}</div>
              <div className="flex flex-wrap gap-1 max-h-24 overflow-auto no-scroll">
                {SAFE_CHAT.map((msg) => <button key={msg} className="chip text-[10px]" onClick={() => store.sendChat(msg)}>{msg}</button>)}
              </div>
              {online.messages.length > 0 && (
                <div className="mt-2 text-xs space-y-1 max-h-24 overflow-auto no-scroll">
                  {online.messages.slice(-6).map((m, i) => <div key={i}><b>{m.from}:</b> {m.text}</div>)}
                </div>
              )}
              <button className="btn btn-primary w-full mt-3" onClick={store.sendRematch}>↻ {t('rematch')}</button>
            </div>
          )}
        </aside>

        <section className="order-1 xl:order-2">
          <div className="panel p-2 sm:p-3 relative">
            <div className="aspect-square w-full max-h-[78vh] mx-auto">
              <Board
                svgRef={svgRef}
                board={board}
                size={setup.size}
                onPlace={handleBoard}
                lastMove={lastMove}
                hints={hints.map((h) => h.index)}
                legalPoints={[...legal, ...liberties]}
                territoryMap={territory}
                highlightGroup={group}
                showCoordinates={settings.showCoordinates}
                animate={settings.animation}
                stoneStyle={settings.stoneStyle}
                disabled={finished || aiThinking || (setup.mode === 'computer' && currentPlayer === 2)}
              />
            </div>
            {deadMode && <div className="absolute top-5 left-5 chip !text-sm">Tandai batu mati · {dead.length} dipilih</div>}
          </div>
          <div className="flex flex-wrap gap-2 mt-3 justify-center">
            <button className="btn btn-gold" onClick={() => { setDeadMode(!deadMode); setDead([]); }} disabled={finished}>✕ {deadMode ? 'Batal menandai' : 'Tandai Mati'}</button>
            <button className="btn btn-primary" onClick={finish} disabled={finished}>✓ {t('finish')}</button>
            <button className="btn" onClick={() => store.navigate('setup')}>{t('newGame')}</button>
          </div>
        </section>

        <aside className="order-3 space-y-3">
          <div className="panel overflow-hidden">
            <div className="flex border-b" style={{ borderColor: 'color-mix(in srgb, var(--text) 10%, transparent)' }}>
              {([['history', '▤', t('moveHistory')], ['hints', '✦', t('hint')], ['analysis', '◎', t('review')]] as const).map(([key, icon, label]) => (
                <button key={key} className="flex-1 py-3 text-xs font-bold" style={{ color: showPanel === key ? 'var(--accent)' : 'var(--muted)', borderBottom: showPanel === key ? '2px solid var(--accent)' : 'none' }} onClick={() => setShowPanel(key)}>
                  {icon} {label}
                </button>
              ))}
            </div>
            <div className="p-3 max-h-[42vh] overflow-auto no-scroll">
              {showPanel === 'history' && (
                moves.length === 0 ? <p className="text-sm" style={{ color: 'var(--muted)' }}>{t('noMoves')}</p> : (
                  <div className="space-y-1">
                    {moves.map((m) => (
                      <button key={m.n} onClick={() => store.gotoMove(m.n)} className={`w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${cursor === m.n ? 'bg-[color:var(--accent)] text-black font-bold' : 'hover:bg-[color:var(--panel-2)]'}`}>
                        <span className="w-8 font-mono opacity-70">{m.n}</span>
                        <span>{m.color === 1 ? '⚫' : '⚪'}</span>
                        <span className="flex-1 font-mono">{m.type === 'pass' ? 'PASS' : `${String.fromCharCode(65 + (m.x ?? 0))}${setup.size - (m.y ?? 0)}`}</span>
                        {m.captured > 0 && <span className="text-xs">+{m.captured}</span>}
                      </button>
                    ))}
                  </div>
                )
              )}
              {showPanel === 'hints' && (
                hints.length === 0 ? <p className="text-sm" style={{ color: 'var(--muted)' }}>Tekan tombol Petunjuk untuk melihat rekomendasi.</p> : (
                  <ol className="space-y-2">
                    {hints.map((h, i) => <li key={h.index} className="text-sm"><b className="text-[color:var(--accent)]">#{i + 1} {store.game?.coord(h.index)}</b> — {h.reason}</li>)}
                  </ol>
                )
              )}
              {showPanel === 'analysis' && (
                analysis ? (
                  <div className="space-y-2 text-sm">
                    <span className={`chip ${analysis.quality === 'mistake' ? '!bg-red-500/20 !text-red-400' : ''}`}>{t(analysis.quality)} · {analysis.score}</span>
                    <p>{analysis.explanation}</p>
                    {analysis.best && <p style={{ color: 'var(--muted)' }}>Alternatif: {store.game?.coord(analysis.best.index)}</p>}
                    {store.review && (
                      <div className="border-t pt-2 mt-2" style={{ borderColor: 'color-mix(in srgb, var(--text) 10%, transparent)' }}>
                        <div className="font-black">Review: {store.review.grade} · {store.review.averageScore}</div>
                        <p style={{ color: 'var(--muted)' }}>{t('mistakes')}: {store.review.mistakes}</p>
                        <p style={{ color: 'var(--muted)' }}>{t('recommendation')}: {t(store.review.recommendation)}</p>
                      </div>
                    )}
                  </div>
                ) : <p className="text-sm" style={{ color: 'var(--muted)' }}>Tekan tombol kualitas langkah untuk menganalisis langkah terakhir.</p>
              )}
            </div>
          </div>

          {finished && (
            <div className="panel p-4 fade-in">
              <h2 className="title text-2xl text-[color:var(--gold)] mb-2">{t('gameOver')}</h2>
              <p className="font-black text-lg mb-2">{resultText}</p>
              {result && <div className="text-sm grid grid-cols-2 gap-1" style={{ color: 'var(--muted)' }}>
                <span>{t('score')} Hitam</span><b className="text-right text-[color:var(--text)]">{result.black}</b>
                <span>{t('score')} Putih</span><b className="text-right text-[color:var(--text)]">{result.white}</b>
                <span>{t('territory')} B / P</span><b className="text-right text-[color:var(--text)]">{result.blackTerritory} / {result.whiteTerritory}</b>
              </div>}
              <div className="grid grid-cols-2 gap-2 mt-4">
                <button className="btn" onClick={() => { const s = store.exportSgf(); downloadText(s, 'modern-go-game.sgf', 'application/x-go-sgf'); }}>{t('exportSgf')}</button>
                <button className="btn" onClick={() => store.saveGame()}>{t('save')}</button>
                <button className="btn" onClick={() => svgRef.current && void downloadSvgAsPng(svgRef.current, 'modern-go-board')}>{t('screenshot')}</button>
                <button className="btn" onClick={() => void shareText(`${resultText} · MODERN GO ARENA`, 'Hasil Pertandingan')}>{t('share')}</button>
              </div>
              <button className="btn btn-primary w-full mt-2" onClick={() => store.newGame()}>{t('newGame')}</button>
            </div>
          )}
          {loading && <Loading text={t('loading')} />}
        </aside>
      </div>
    </div>
  );
}
