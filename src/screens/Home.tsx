import { useGameStore } from '../store/useGameStore';
import { translate } from '../i18n';
import { PageTitle } from '../components/Shell';
import type { Mode } from '../store/model';

export function Home() {
  const lang = useGameStore((s) => s.settings.language);
  const t = (k: string) => translate(lang, k);
  const navigate = useGameStore((s) => s.navigate);
  const updateSetup = useGameStore((s) => s.updateSetup);
  const loadGame = useGameStore((s) => s.loadGame);
  const saved = useGameStore((s) => s.savedGames);
  const leaderboardEnabled = useGameStore((s) => s.settings.leaderboardEnabled);
  const last = saved.find((g) => g.id === 'last') ?? saved[0];

  const cards: Array<{ icon: string; title: string; desc: string; mode?: Mode; screen?: string; accent: string; badge?: string }> = [
    { icon: '🤖', title: t('playComputer'), desc: '5 tingkat AI + handicap + analisis langkah', mode: 'computer', accent: 'from-emerald-500/25 to-teal-700/10', badge: 'AI' },
    { icon: '⚔️', title: t('playHuman'), desc: 'Lokal, online dengan kode room, atau IFP', mode: 'local', accent: 'from-amber-500/25 to-orange-700/10', badge: 'PVP' },
    { icon: '🎓', title: t('training'), desc: '11 materi interaktif dari dasar hingga strategi', screen: 'training', accent: 'from-sky-500/25 to-blue-700/10' },
    { icon: '🧩', title: t('puzzle'), desc: 'Teka-teki hidup-mati, menangkap, dan strategi', screen: 'puzzles', accent: 'from-fuchsia-500/25 to-purple-700/10' },
    { icon: '🕘', title: t('history'), desc: 'Replay, SGF, ekspor, dan statistik', screen: 'history', accent: 'from-slate-400/20 to-slate-700/10' },
    ...(leaderboardEnabled ? [{ icon: '🏆', title: t('leaderboard'), desc: 'ELO, XP, kemenangan, dan tantangan harian', screen: 'leaderboard', accent: 'from-yellow-500/25 to-amber-700/10' }] : []),
    { icon: '⚙️', title: t('settings'), desc: 'Bahasa, tema, suara, aturan, dan privasi', screen: 'settings', accent: 'from-cyan-500/20 to-indigo-700/10' },
  ];

  const open = (card: (typeof cards)[number]) => {
    if (card.mode) {
      updateSetup({ mode: card.mode });
      navigate('setup');
    } else if (card.screen) navigate(card.screen as 'training');
  };

  return (
    <div className="lg:pl-16 fade-in">
      <div className="relative overflow-hidden panel p-6 sm:p-10 mb-6">
        <div className="absolute -right-16 -top-24 w-72 h-72 rounded-full bg-jade/10 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-6">
          <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-jade via-emerald-700 to-[#071b18] grid place-items-center shadow-glow text-5xl sm:text-7xl text-[#f5e7cd]">碁</div>
          <div className="flex-1 min-w-[260px]">
            <h1 className="title text-4xl sm:text-6xl text-[color:var(--gold)] leading-none">{t('appName')}</h1>
            <p className="mt-3 text-base sm:text-xl font-semibold" style={{ color: 'var(--muted)' }}>{t('tagline')}</p>
            <p className="mt-2 max-w-2xl text-sm" style={{ color: 'var(--muted)' }}>
              Papan 9×9 / 13×13 / 19×19 · Aturan Jepang & Tiongkok · Offline PWA · Optimal untuk layar sentuh dan Interactive Flat Panel.
            </p>
          </div>
          {last && (
            <button className="btn btn-primary" onClick={() => void loadGame(last.id)}>
              ▶ {t('resume')}
            </button>
          )}
        </div>
      </div>

      <PageTitle title={t('home')} subtitle="Pilih pintu masuk untuk bermain atau belajar." />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map((c) => (
          <button key={c.title} onClick={() => open(c)} className="panel p-5 text-left transition hover:-translate-y-1 hover:shadow-glow active:scale-[.98] min-h-[150px] flex flex-col">
            <div className="flex items-start justify-between">
              <span className="text-4xl">{c.icon}</span>
              {c.badge && <span className="chip">{c.badge}</span>}
            </div>
            <h2 className="mt-3 text-xl font-black">{c.title}</h2>
            <p className="text-sm mt-1 flex-1" style={{ color: 'var(--muted)' }}>{c.desc}</p>
            <span className={`mt-3 h-1 rounded-full bg-gradient-to-r ${c.accent}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
