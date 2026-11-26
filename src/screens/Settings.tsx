import type { ReactNode } from 'react';
import { PageTitle } from '../components/Shell';
import { translate } from '../i18n';
import type { Language, Theme } from '../store/model';
import { useGameStore } from '../store/useGameStore';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="panel p-5 mb-4"><h2 className="font-black text-lg mb-4">{title}</h2>{children}</section>;
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button className="w-full flex items-center justify-between gap-4 py-2 text-left" onClick={() => onChange(!value)}>
      <span className="font-semibold">{label}</span>
      <span className={`relative w-14 h-8 rounded-full transition ${value ? 'bg-[color:var(--accent)]' : 'bg-[color:var(--panel-2)]'}`}>
        <span className={`absolute top-1 w-6 h-6 rounded-full bg-white transition-all ${value ? 'left-7' : 'left-1'}`} />
      </span>
    </button>
  );
}

export function Settings() {
  const settings = useGameStore((s) => s.settings);
  const update = useGameStore((s) => s.updateSettings);
  const navigate = useGameStore((s) => s.navigate);
  const profile = useGameStore((s) => s.profile);
  const t = (k: string) => translate(settings.language, k);

  return (
    <div className="lg:pl-16 fade-in max-w-4xl">
      <PageTitle title={t('settings')} subtitle="Preferensi disimpan lokal pada perangkat." action={<button className="btn" onClick={() => navigate('home')}>← {t('back')}</button>} />

      <Section title={t('language') + ' & ' + t('theme')}>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">{t('language')}</label>
            <div className="grid grid-cols-2 gap-2">
              {(['id', 'en'] as Language[]).map((l) => <button key={l} className="btn" style={settings.language === l ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined} onClick={() => update({ language: l })}>{l === 'id' ? 'Bahasa Indonesia' : 'English'}</button>)}
            </div>
          </div>
          <div>
            <label className="label">{t('theme')}</label>
            <div className="grid grid-cols-3 gap-2">
              {(['dark', 'light', 'wood'] as Theme[]).map((th) => <button key={th} className="btn" style={settings.theme === th ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined} onClick={() => update({ theme: th })}>{th === 'dark' ? 'Gelap' : th === 'light' ? 'Terang' : 'Kayu'}</button>)}
            </div>
          </div>
        </div>
        <div className="mt-4">
          <label className="label">Desain Batu</label>
          <div className="grid grid-cols-3 gap-2">
            {(['classic', 'glass', 'flat'] as const).map((st) => <button key={st} className="btn" style={settings.stoneStyle === st ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined} onClick={() => update({ stoneStyle: st })}>{st}</button>)}
          </div>
        </div>
      </Section>

      <Section title="Pengalaman Bermain">
        <Toggle label={t('sound')} value={settings.sound} onChange={(v) => update({ sound: v })} />
        <Toggle label={t('animation')} value={settings.animation} onChange={(v) => update({ animation: v })} />
        <Toggle label={t('coordinates')} value={settings.showCoordinates} onChange={(v) => update({ showCoordinates: v })} />
        <div className="mt-4">
          <label className="label">{t('hints')}: {settings.hintCount}</label>
          <input type="range" min="1" max="5" className="w-full accent-[color:var(--accent)]" value={settings.hintCount} onChange={(e) => update({ hintCount: Number(e.target.value) })} />
        </div>
      </Section>

      <Section title={t('privacy')}>
        <Toggle label={t('leaderboard')} value={settings.leaderboardEnabled} onChange={(v) => update({ leaderboardEnabled: v })} />
        <Toggle label={t('analytics')} value={settings.analyticsAllowed} onChange={(v) => update({ analyticsAllowed: v })} />
        <Toggle label={t('autosave')} value={settings.autosave} onChange={(v) => update({ autosave: v })} />
        <p className="text-xs mt-3" style={{ color: 'var(--muted)' }}>Data profil, pertandingan, dan pengaturan hanya disimpan di browser/perangkat ini. Tidak ada data pribadi yang dikirim tanpa persetujuan.</p>
      </Section>

      <Section title={t('gtpEngine')}>
        <input className="input" placeholder="ws://localhost:8790" value={settings.gtpUrl} onChange={(e) => update({ gtpUrl: e.target.value })} />
        <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>Kosongkan untuk memakai engine lokal bawaan. Level Expert otomatis memakai engine GTP bila tersedia, otherwise fallback lokal.</p>
      </Section>

      <Section title="Profil Lokal">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="panel p-3"><div className="text-2xl font-black">{profile.level}</div><div className="text-xs" style={{ color: 'var(--muted)' }}>{t('level')}</div></div>
          <div className="panel p-3"><div className="text-2xl font-black">{profile.xp}</div><div className="text-xs" style={{ color: 'var(--muted)' }}>{t('xp')}</div></div>
          <div className="panel p-3"><div className="text-2xl font-black">{profile.elo}</div><div className="text-xs" style={{ color: 'var(--muted)' }}>{t('elo')}</div></div>
        </div>
      </Section>
    </div>
  );
}
