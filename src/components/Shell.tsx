import type { ReactNode } from 'react';
import { useGameStore } from '../store/useGameStore';
import { translate } from '../i18n';
import type { Screen } from '../store/model';

const nav: Array<{ key: Screen; icon: string; label: string }> = [
  { key: 'home', icon: '⌂', label: 'home' },
  { key: 'training', icon: '◈', label: 'training' },
  { key: 'puzzles', icon: '✦', label: 'puzzle' },
  { key: 'history', icon: '▤', label: 'history' },
  { key: 'leaderboard', icon: '♛', label: 'leaderboard' },
  { key: 'settings', icon: '⚙', label: 'settings' },
];

export function Shell({ children, hideNav = false }: { children: ReactNode; hideNav?: boolean }) {
  const screen = useGameStore((s) => s.screen);
  const navigate = useGameStore((s) => s.navigate);
  const lang = useGameStore((s) => s.settings.language);
  const profile = useGameStore((s) => s.profile);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 border-b backdrop-blur-xl" style={{ background: 'color-mix(in srgb, var(--bg) 86%, transparent)', borderColor: 'color-mix(in srgb, var(--text) 10%, transparent)' }}>
        <div className="mx-auto max-w-[1600px] px-4 py-2 flex items-center gap-3">
          <button className="flex items-center gap-2 text-left" onClick={() => navigate('home')} aria-label="Modern Go Arena">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-gradient-to-br from-jade to-emerald-900 text-xl font-black shadow-glow">碁</span>
            <span className="hidden sm:block">
              <span className="title block leading-none text-base text-[color:var(--gold)]">MODERN GO ARENA</span>
              <span className="text-[10px] tracking-[.25em] uppercase" style={{ color: 'var(--muted)' }}>{translate(lang, 'tagline')}</span>
            </span>
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-2 text-xs">
            <span className="chip">Lv {profile.level}</span>
            <span className="chip hidden sm:inline-flex">{profile.xp} XP</span>
            <span className="chip hidden md:inline-flex">{profile.elo} ELO</span>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-[1600px] px-3 sm:px-5 py-5 pb-24 lg:pb-6">{children}</main>

      {!hideNav && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-xl" style={{ background: 'color-mix(in srgb, var(--panel) 94%, transparent)', borderColor: 'color-mix(in srgb, var(--text) 10%, transparent)' }}>
          <div className="grid grid-cols-6 h-[68px]">
            {nav.map((n) => (
              <button key={n.key} onClick={() => navigate(n.key)} className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${screen === n.key ? 'text-[color:var(--accent)]' : ''}`} style={{ color: screen === n.key ? 'var(--accent)' : 'var(--muted)' }}>
                <span className="text-xl leading-none">{n.icon}</span>
                <span>{translate(lang, n.label).split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </nav>
      )}
      {!hideNav && (
        <nav className="hidden lg:flex fixed left-3 top-1/2 -translate-y-1/2 z-30 flex-col gap-2 panel p-2">
          {nav.map((n) => (
            <button key={n.key} onClick={() => navigate(n.key)} title={translate(lang, n.label)} className={`w-11 h-11 rounded-xl text-xl transition ${screen === n.key ? 'bg-[color:var(--accent)] text-black' : 'hover:bg-[color:var(--panel-2)]'}`} style={screen === n.key ? undefined : { color: 'var(--muted)' }}>
              {n.icon}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}

export function Toast() {
  const toast = useGameStore((s) => s.toast);
  const clear = useGameStore((s) => s.clearToast);
  if (!toast) return null;
  const color = toast.kind === 'error' ? '#ef4444' : toast.kind === 'success' ? '#2ec4a6' : '#e3b341';
  return (
    <button onClick={clear} className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] max-w-[92vw] rounded-xl px-5 py-3 text-sm font-bold shadow-2xl fade-in" style={{ background: color, color: '#08131a' }}>
      {toast.text}
    </button>
  );
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div>
        <h1 className="title text-3xl sm:text-4xl text-[color:var(--gold)]">{title}</h1>
        {subtitle && <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, text, action }: { icon: string; text: string; action?: ReactNode }) {
  return (
    <div className="panel p-10 text-center fade-in">
      <div className="text-5xl mb-3 opacity-70">{icon}</div>
      <p className="font-semibold" style={{ color: 'var(--muted)' }}>{text}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function Loading({ text }: { text?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 p-8">
      <span className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'var(--accent)' }} />
      <span style={{ color: 'var(--muted)' }}>{text ?? '…'}</span>
    </div>
  );
}
