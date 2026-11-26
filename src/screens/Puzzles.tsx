import { useMemo, useState } from 'react';
import { Board } from '../components/Board';
import { EmptyState, PageTitle } from '../components/Shell';
import { puzzles } from '../data/puzzles';
import { Game, idx } from '../engine';
import { translate } from '../i18n';
import { useGameStore } from '../store/useGameStore';

export function Puzzles() {
  const lang = useGameStore((s) => s.settings.language);
  const settings = useGameStore((s) => s.settings);
  const profile = useGameStore((s) => s.profile);
  const award = useGameStore((s) => s.awardActivity);
  const navigate = useGameStore((s) => s.navigate);
  const t = (k: string) => translate(lang, k);
  const [selected, setSelected] = useState(0);
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState('');
  const [solved, setSolved] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const puzzle = puzzles[selected];

  const game = useMemo(() => {
    const g = new Game({ size: 9, ruleset: 'japanese', komi: 6.5, handicap: 0, suicideAllowed: false, koRule: 'simple', scoring: 'territory' });
    g.initialBoard.fill(0);
    g.handicapStones = [];
    for (const [x, y, c] of puzzle.setup) g.initialBoard[idx(9, x, y)] = c;
    if (puzzle.turn === 2) g.handicapStones = [-1];
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, version]);
  void version;

  const reset = () => { setSolved(false); setMessage(''); setShowHint(false); setVersion((v) => v + 1); };

  const attempt = (index: number) => {
    if (solved) return;
    const check = game.isLegal(index);
    if (!check.ok) { setMessage(t('illegal')); return; }
    game.play(index);
    setVersion((v) => v + 1);
    const captured = check.captured?.length ?? 0;
    const captureOk = puzzle.category !== 'capture' && puzzle.category !== 'life' ? true : captured > 0;
    if (puzzle.targets.includes(index) && captureOk) {
      setSolved(true);
      setMessage(`${t('solved')} +${puzzle.points} XP`);
      award('puzzle', puzzle.id, puzzle.points);
    } else {
      setMessage('Langkah belum menyelesaikan soal. ' + puzzle.hint);
    }
  };

  if (!puzzle) return <EmptyState icon="✦" text="Soal tidak tersedia." />;

  return (
    <div className="lg:pl-16 fade-in">
      <PageTitle title={t('puzzle')} subtitle="Latih pembacaan atari, penangkapan, pertahanan, dan hidup-mati." action={<button className="btn" onClick={() => navigate('home')}>← {t('back')}</button>} />
      <div className="grid lg:grid-cols-[260px_minmax(0,1fr)] gap-4">
        <div className="panel p-3 max-h-[72vh] overflow-auto no-scroll">
          <div className="font-black mb-2">Daftar Soal</div>
          {puzzles.map((p, i) => (
            <button key={p.id} onClick={() => { setSelected(i); reset(); }} className={`w-full text-left rounded-xl px-3 py-2 mb-1 ${i === selected ? 'bg-[color:var(--accent)] text-black' : 'hover:bg-[color:var(--panel-2)]'}`}>
              <div className="font-bold text-sm">{i + 1}. {p.title}</div>
              <div className="text-xs opacity-75">{p.category} · Lv{p.level} · {p.points} XP</div>
              {profile.badges.includes(`puzzle-${p.id}`) && <span className="text-xs">✓ Selesai</span>}
            </button>
          ))}
        </div>
        <div className="grid md:grid-cols-[minmax(0,1fr)_280px] gap-4">
          <div className="panel p-3">
            <div className="aspect-square max-h-[72vh] mx-auto">
              <Board board={game.board()} size={9} onPlace={attempt} hints={showHint ? puzzle.targets : []} animate={settings.animation} stoneStyle={settings.stoneStyle} showCoordinates={settings.showCoordinates} />
            </div>
          </div>
          <div className="panel p-4 space-y-3">
            <span className="chip">{puzzle.category.toUpperCase()} · LEVEL {puzzle.level}</span>
            <h2 className="title text-2xl text-[color:var(--gold)]">{puzzle.title}</h2>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>{t('puzzleGoal')}: {puzzle.category === 'capture' || puzzle.category === 'life' ? 'Tangkap kelompok lawan.' : 'Temukan langkah terbaik.'}</p>
            <p className="text-sm">Bermain sebagai {puzzle.turn === 1 ? '⚫ Hitam' : '⚪ Putih'}.</p>
            <button className="btn w-full" onClick={() => setShowHint((v) => !v)}>💡 {showHint ? 'Sembunyikan' : t('hint')}</button>
            {showHint && <p className="text-sm text-[color:var(--accent)]">{puzzle.hint}</p>}
            {message && <p className={`text-sm font-bold ${solved ? 'text-[color:var(--accent)]' : 'text-red-400'}`}>{message}</p>}
            {solved && <p className="text-sm">{puzzle.explanation}</p>}
            <button className="btn w-full" onClick={reset}>↺ {t('tryAgain')}</button>
            <button className="btn btn-primary w-full" onClick={() => { if (selected + 1 < puzzles.length) { setSelected(selected + 1); reset(); } else navigate('home'); }}>{t('next')} →</button>
          </div>
        </div>
      </div>
    </div>
  );
}
