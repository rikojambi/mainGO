import { useMemo, useState } from 'react';
import { Board } from '../components/Board';
import { EmptyState, PageTitle } from '../components/Shell';
import { lessons } from '../data/training';
import { Game, idx } from '../engine';
import { translate } from '../i18n';
import { useGameStore } from '../store/useGameStore';

export function Training() {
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
  const lesson = lessons[selected];

  const game = useMemo(() => {
    const g = new Game({ size: 9, ruleset: 'japanese', komi: 6.5, handicap: 0, suicideAllowed: false, koRule: 'simple', scoring: 'territory' });
    g.initialBoard.fill(0);
    g.handicapStones = [];
    for (const [x, y, c] of lesson.setup) g.initialBoard[idx(9, x, y)] = c;
    if (lesson.turn === 2) g.handicapStones = [-1];
    for (const [x, y] of lesson.script ?? []) g.play(idx(9, x, y));
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, version]);

  void version;

  const reset = () => {
    setSolved(false);
    setMessage('');
    setShowHint(false);
    setVersion((v) => v + 1);
  };

  const attempt = (index: number) => {
    if (solved) return;
    const check = game.isLegal(index);
    if (!check.ok && lesson.id === 'ko' && check.reason === 'ko') {
      setSolved(true);
      setMessage(lesson.success);
      award('lesson', lesson.id, 20);
      return;
    }
    if (!check.ok) {
      setMessage(check.reason === 'occupied' ? t('occupied') : check.reason === 'suicide' ? t('suicideBlocked') : t('illegal'));
      return;
    }
    game.play(index);
    setVersion((v) => v + 1);
    if (lesson.targets.includes(index)) {
      setSolved(true);
      setMessage(lesson.success);
      award('lesson', lesson.id, 20);
    } else {
      setMessage('Belum tepat. ' + lesson.hint);
    }
  };

  if (!lesson) return <EmptyState icon="◈" text="Materi tidak tersedia." />;

  return (
    <div className="lg:pl-16 fade-in">
      <PageTitle title={t('training')} subtitle="11 materi interaktif, lengkap dengan demonstrasi pada papan 9×9." action={<button className="btn" onClick={() => navigate('home')}>← {t('back')}</button>} />
      <div className="grid lg:grid-cols-[280px_minmax(0,1fr)] gap-4">
        <div className="panel p-3 max-h-[70vh] overflow-auto no-scroll">
          <div className="font-black mb-2">Daftar Materi</div>
          {lessons.map((l, i) => (
            <button key={l.id} onClick={() => { setSelected(i); reset(); }} className={`w-full text-left rounded-xl px-3 py-2 mb-1 ${i === selected ? 'bg-[color:var(--accent)] text-black' : 'hover:bg-[color:var(--panel-2)]'}`}>
              <div className="font-bold text-sm">{i + 1}. {l.title}</div>
              <div className="text-xs opacity-75">{l.subtitle}</div>
              {profile.badges.includes(`lesson-${l.id}`) && <span className="text-xs">✓ Selesai</span>}
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-[minmax(0,1fr)_280px] gap-4">
          <div className="panel p-3">
            <div className="aspect-square max-h-[72vh] mx-auto">
              <Board board={game.board()} size={9} onPlace={attempt} lastMove={undefined} hints={showHint ? lesson.targets : []} animate={settings.animation} stoneStyle={settings.stoneStyle} showCoordinates={settings.showCoordinates} />
            </div>
          </div>
          <div className="panel p-4 space-y-3">
            <span className="chip">Materi {selected + 1} / {lessons.length}</span>
            <h2 className="title text-2xl text-[color:var(--gold)]">{lesson.title}</h2>
            <p className="font-semibold" style={{ color: 'var(--muted)' }}>{lesson.subtitle}</p>
            <p className="text-sm leading-relaxed">{lesson.explanation}</p>
            <button className="btn w-full" onClick={() => setShowHint((v) => !v)}>💡 {showHint ? 'Sembunyikan' : t('hint')}</button>
            {showHint && <p className="text-sm text-[color:var(--accent)]">{lesson.hint}<br /><span style={{ color: 'var(--muted)' }}>Target: {lesson.targetNote}</span></p>}
            {message && <p className={`text-sm font-bold ${solved ? 'text-[color:var(--accent)]' : 'text-red-400'}`}>{message}</p>}
            {solved && (
              <div className="bg-[color:var(--accent)]/10 rounded-xl p-3 text-sm">
                ✓ {t('lessonDone')} · +20 XP
                <button className="btn btn-primary w-full mt-2" onClick={() => { if (selected + 1 < lessons.length) { setSelected(selected + 1); reset(); } else navigate('home'); }}>{t('next')} →</button>
              </div>
            )}
            <button className="btn w-full" onClick={reset}>↺ Ulangi Materi</button>
          </div>
        </div>
      </div>
    </div>
  );
}
