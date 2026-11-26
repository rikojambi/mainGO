import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { Shell, Toast } from './components/Shell';
import { Game } from './screens/Game';
import { History } from './screens/History';
import { Home } from './screens/Home';
import { Leaderboard } from './screens/Leaderboard';
import { Puzzles } from './screens/Puzzles';
import { Settings } from './screens/Settings';
import { Setup } from './screens/Setup';
import { Training } from './screens/Training';
import { useGameStore } from './store/useGameStore';
import { translate } from './i18n';

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Modern Go Arena error', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen grid place-items-center p-6">
          <div className="panel p-8 max-w-lg text-center">
            <div className="text-5xl mb-3">⚠</div>
            <h1 className="title text-2xl mb-2">{translate('id', 'error')}</h1>
            <p className="text-sm mb-4" style={{ color: 'var(--muted)' }}>{this.state.error.message}</p>
            <button className="btn btn-primary" onClick={() => { this.setState({ error: null }); location.reload(); }}>{translate('id', 'retry')}</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function Router() {
  const screen = useGameStore((s) => s.screen);
  const theme = useGameStore((s) => s.settings.theme);
  const hydrated = useGameStore((s) => s.hydrated);
  const lang = useGameStore((s) => s.settings.language);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = lang;
  }, [theme, lang]);

  if (!hydrated) {
    return <div className="min-h-screen grid place-items-center"><div className="text-xl font-black animate-pulse">{translate(lang, 'loading')}</div></div>;
  }

  if (screen === 'game') {
    return <Game />;
  }

  const pages = {
    home: <Home />,
    setup: <Setup />,
    training: <Training />,
    puzzles: <Puzzles />,
    history: <History />,
    leaderboard: <Leaderboard />,
    settings: <Settings />,
  };

  return <Shell>{pages[screen] ?? pages.home}</Shell>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <Router />
      <Toast />
    </ErrorBoundary>
  );
}
