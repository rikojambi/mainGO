import { useState } from 'react';
import { EmptyState, PageTitle } from '../components/Shell';
import { achievements } from '../data/achievements';
import { translate } from '../i18n';
import { useGameStore } from '../store/useGameStore';

type Tab = 'player' | 'class' | 'school' | 'local' | 'online';

export function Leaderboard() {
  const lang = useGameStore((s) => s.settings.language);
  const t = (k: string) => translate(lang, k);
  const profile = useGameStore((s) => s.profile);
  const enabled = useGameStore((s) => s.settings.leaderboardEnabled);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const games = useGameStore((s) => s.savedGames);
  const navigate = useGameStore((s) => s.navigate);
  const [tab, setTab] = useState<Tab>('player');

  if (!enabled) {
    return <div className="lg:pl-16"><PageTitle title={t('leaderboard')} /><EmptyState icon="🚫" text={t('leaderboardOff')} action={<button className="btn" onClick={() => updateSettings({ leaderboardEnabled: true })}>Aktifkan</button>} /></div>;
  }

  const winRate = profile.gamesPlayed ? Math.round((profile.wins / profile.gamesPlayed) * 100) : 0;
  const tabs: Array<[Tab, string]> = [['player', 'Pemain'], ['class', t('classRank')], ['school', t('school')], ['local', t('localTournament')], ['online', t('onlineTournament')]];

  return (
    <div className="lg:pl-16 fade-in">
      <PageTitle title={t('leaderboard')} subtitle="Peringkat dihitung dari hasil pertandingan yang benar-benar dimainkan pada perangkat ini." action={<button className="btn" onClick={() => navigate('home')}>← {t('back')}</button>} />
      <div className="flex flex-wrap gap-2 mb-4">
        {tabs.map(([key, label]) => <button key={key} className="btn" style={tab === key ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined} onClick={() => setTab(key)}>{label}</button>)}
      </div>

      {tab === 'player' && (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="panel p-6 relative overflow-hidden">
            <div className="absolute -right-8 -top-8 text-9xl opacity-5">♛</div>
            <div className="text-sm uppercase tracking-widest" style={{ color: 'var(--muted)' }}>Peringkat Anda</div>
            <div className="title text-5xl text-[color:var(--gold)] mt-2">#{1}</div>
            <div className="mt-5 grid grid-cols-2 gap-4">
              {[
                [t('elo'), profile.elo], [t('xp'), profile.xp], [t('level'), profile.level],
                [t('wins'), profile.wins], [t('losses'), profile.losses], [t('winRate'), `${winRate}%`],
              ].map(([label, value]) => <div key={String(label)}><div className="text-xs uppercase" style={{ color: 'var(--muted)' }}>{label}</div><div className="text-2xl font-black">{value}</div></div>)}
            </div>
            <div className="mt-5">
              <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--muted)' }}><span>{t('dailyChallenge')}</span><span>{profile.dailyProgress}/3</span></div>
              <div className="h-3 rounded-full bg-black/20 overflow-hidden"><div className="h-full bg-[color:var(--accent)]" style={{ width: `${Math.min(100, profile.dailyProgress / 3 * 100)}%` }} /></div>
            </div>
          </div>
          <div className="panel p-6">
            <h2 className="font-black text-xl mb-3">{t('badges')}</h2>
            {profile.badges.length === 0 ? <p style={{ color: 'var(--muted)' }}>{t('noBadges')}</p> : (
              <div className="grid grid-cols-2 gap-2">
                {achievements.filter((a) => profile.badges.includes(a.id)).map((a) => (
                  <div key={a.id} className="rounded-xl p-3" style={{ background: 'var(--panel-2)' }}>
                    <div className="text-2xl">{a.icon}</div>
                    <div className="font-bold text-sm">{a.name}</div>
                    <div className="text-xs" style={{ color: 'var(--muted)' }}>{a.description}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'local' && (games.length === 0 ? <EmptyState icon="🗺️" text={t('emptyHistory')} /> : (
        <div className="panel overflow-hidden">
          <table className="w-full text-sm"><thead><tr className="text-left uppercase text-xs" style={{ color: 'var(--muted)' }}>
            <th className="p-3">#</th><th className="p-3">Pertandingan</th><th className="p-3">Mode</th><th className="p-3">Hasil</th><th className="p-3">Tanggal</th>
          </tr></thead><tbody>
            {games.map((g, i) => <tr key={g.id} className="border-t" style={{ borderColor: 'color-mix(in srgb, var(--text) 8%, transparent)' }}>
              <td className="p-3 font-mono">{i + 1}</td>
              <td className="p-3 font-bold">{g.names.black} vs {g.names.white}</td>
              <td className="p-3">{g.mode}</td>
              <td className="p-3">{g.result?.winner ? (g.result.winner === 1 ? g.names.black : g.names.white) : '—'}</td>
              <td className="p-3">{new Date(g.at).toLocaleDateString()}</td>
            </tr>)}
          </tbody></table>
        </div>
      ))}

      {(tab === 'class' || tab === 'school' || tab === 'online') && (
        <EmptyState icon="🌐" text={tab === 'online' ? 'Peringkat online akan muncul setelah turnamen online terhubung ke server sekolah.' : `Data ${tab === 'class' ? 'kelas' : 'sekolah'} tidak dibuat otomatis. Tambahkan peserta melalui turnamen online untuk melihat peringkat.`} action={<button className="btn" onClick={() => navigate('setup')}>Buat Pertandingan</button>} />
      )}
    </div>
  );
}
