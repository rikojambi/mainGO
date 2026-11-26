import type { Mode, Profile } from '../store/model';

export interface AchievementContext {
  profile: Profile;
  mode?: Mode;
  won?: boolean;
  puzzleSolved?: boolean;
  lessonDone?: boolean;
  boardSize?: number;
  aiLevel?: number;
  perfectGame?: boolean;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  xp: number;
  test: (ctx: AchievementContext) => boolean;
}

export const achievements: Achievement[] = [
  { id: 'first-step', name: 'Langkah Pertama', description: 'Selesaikan pertandingan pertama.', icon: '⚫', xp: 20, test: (c) => c.profile.gamesPlayed >= 1 },
  { id: 'first-win', name: 'Kemenangan Pertama', description: 'Menang dalam pertandingan.', icon: '🏆', xp: 40, test: (c) => c.profile.wins >= 1 },
  { id: 'five-win', name: 'Petarung 5', description: 'Raih 5 kemenangan.', icon: '🥇', xp: 80, test: (c) => c.profile.wins >= 5 },
  { id: 'streak-learner', name: 'Murid Rajin', description: 'Selesaikan 3 materi akademi.', icon: '📚', xp: 30, test: (c) => (c.profile.badges.filter((b) => b.startsWith('lesson-')).length >= 3) },
  { id: 'puzzle-1', name: 'Pemecah Teka-teki', description: 'Selesaikan teka-teki pertama.', icon: '🧩', xp: 25, test: (c) => Boolean(c.puzzleSolved) },
  { id: 'board-19', name: 'Maraton 19', description: 'Bermain di papan 19x19.', icon: '🗺️', xp: 35, test: (c) => c.boardSize === 19 },
  { id: 'expert-slayer', name: 'Penakluk Ahli', description: 'Kalahkan AI level Expert.', icon: '⭐', xp: 100, test: (c) => Boolean(c.won && c.aiLevel === 5 && c.mode === 'computer') },
  { id: 'teacher', name: 'Guru Hebat', description: 'Gunakan mode Classroom.', icon: '🎓', xp: 30, test: (c) => c.mode === 'ifp-classroom' },
  { id: 'perfect', name: 'Langkah Sempurna', description: 'Raih akurasi 90% dalam review.', icon: '🎯', xp: 50, test: (c) => Boolean(c.perfectGame) },
];

export function evaluateAchievements(ctx: AchievementContext): Achievement[] {
  return achievements.filter((a) => !ctx.profile.badges.includes(a.id) && a.test(ctx));
}
