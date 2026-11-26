import { useRef } from 'react';
import { EmptyState, PageTitle } from '../components/Shell';
import { translate } from '../i18n';
import { downloadText } from '../services/share';
import { toSgf } from '../engine/sgf';
import { deserializeSnapshotSafe } from '../store/snapshot';
import { useGameStore } from '../store/useGameStore';

export function History() {
  const lang = useGameStore((s) => s.settings.language);
  const t = (k: string) => translate(lang, k);
  const games = useGameStore((s) => s.savedGames);
  const loadGame = useGameStore((s) => s.loadGame);
  const deleteGame = useGameStore((s) => s.deleteGame);
  const importSgf = useGameStore((s) => s.importSgf);
  const navigate = useGameStore((s) => s.navigate);
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = async (file?: File) => {
    if (!file) return;
    try {
      importSgf(await file.text());
    } catch {
      // store shows error state
    }
  };

  return (
    <div className="lg:pl-16 fade-in">
      <PageTitle title={t('history')} subtitle="Pertandingan tersimpan otomatis di perangkat. Impor/ekspor SGF kapan saja." action={<button className="btn" onClick={() => navigate('home')}>← {t('back')}</button>} />
      <div className="flex flex-wrap gap-2 mb-4">
        <button className="btn btn-primary" onClick={() => navigate('setup')}>+ {t('newGame')}</button>
        <button className="btn" onClick={() => fileRef.current?.click()}>⇧ {t('importSgf')}</button>
        <input ref={fileRef} type="file" accept=".sgf,text/plain" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
      </div>
      {games.length === 0 ? (
        <EmptyState icon="▤" text={t('emptyHistory')} action={<button className="btn btn-primary" onClick={() => navigate('setup')}>{t('start')}</button>} />
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {games.map((g) => (
            <div key={g.id} className="panel p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="chip">{g.mode}</span>
                <span className="text-xs" style={{ color: 'var(--muted)' }}>{new Date(g.at).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}</span>
              </div>
              <div className="font-black text-lg mt-3 truncate">{g.names.black} ⚫ vs ⚪ {g.names.white}</div>
              <div className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
                {g.snapshot.config.size}×{g.snapshot.config.size} · {g.snapshot.moves.length} langkah
                {g.result?.winner ? ` · Pemenang: ${g.result.winner === 1 ? g.names.black : g.names.white}` : ''}
              </div>
              <div className="grid grid-cols-3 gap-2 mt-4">
                <button className="btn text-xs" onClick={() => void loadGame(g.id)}>▶ {t('open')}</button>
                <button className="btn text-xs" onClick={() => downloadText(toSgf(deserializeSnapshotSafe(g.snapshot)), `game-${g.id}.sgf`, 'application/x-go-sgf')}>{t('exportSgf')}</button>
                <button className="btn btn-danger text-xs" onClick={() => void deleteGame(g.id)}>{t('delete')}</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
