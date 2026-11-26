import { idx } from '../engine/board';
import type { Color, Stone } from '../engine';

export interface Puzzle {
  id: string;
  title: string;
  category: 'capture' | 'defend' | 'atari' | 'strategy' | 'life';
  level: 1 | 2 | 3;
  points: number;
  turn: Color;
  setup: Array<[number, number, Stone]>;
  targets: number[];
  hint: string;
  explanation: string;
}

const p = (x: number, y: number) => idx(9, x, y);

export const puzzles: Puzzle[] = [
  {
    id: 'cap-1', title: 'Tangkap Satu Batu', category: 'capture', level: 1, points: 10, turn: 1,
    setup: [[4, 4, 2], [5, 4, 1], [4, 5, 1], [4, 3, 1]], targets: [p(3, 4)],
    hint: 'Batu putih tinggal satu liberty.', explanation: 'Mengisi liberty terakhir langsung menangkap batu.',
  },
  {
    id: 'cap-2', title: 'Tangkap Dua Batu', category: 'capture', level: 2, points: 20, turn: 1,
    setup: [[3, 4, 2], [3, 5, 2], [2, 4, 1], [2, 5, 1], [3, 3, 1], [4, 5, 1], [3, 6, 1]],
    targets: [p(4, 4)], hint: 'Kedua batu putih berbagi satu liberty di kanan.',
    explanation: 'Kelompok yang kehilangan seluruh liberty ditangkap bersama.',
  },
  {
    id: 'def-1', title: 'Selamatkan Kelompok', category: 'defend', level: 2, points: 20, turn: 1,
    setup: [[4, 4, 1], [4, 3, 2], [5, 4, 2], [4, 5, 2], [3, 4, 2]],
    targets: [p(3, 3), p(5, 3), p(5, 5), p(3, 5)],
    hint: 'Perluas kelompok Hitam ke arah yang masih aman.', explanation: 'Menambah liberty membuat kelompok lebih sulit ditangkap.',
  },
  {
    id: 'ata-1', title: 'Atari!', category: 'atari', level: 1, points: 10, turn: 1,
    setup: [[4, 4, 2], [3, 4, 1], [4, 3, 1], [4, 5, 1]], targets: [p(5, 4)],
    hint: 'Satu liberty lagi sebelum tertangkap.', explanation: 'Atari adalah ancaman menangkap pada langkah berikutnya.',
  },
  {
    id: 'str-1', title: 'Invasi Sudut', category: 'strategy', level: 3, points: 30, turn: 1,
    setup: [[3, 3, 2], [5, 5, 2], [2, 6, 2]], targets: [p(3, 5), p(5, 3), p(2, 2)],
    hint: 'Cari titik yang memisahkan batu putih.', explanation: 'Memisahkan kelompok lawan menciptakan dua target sekaligus.',
  },
  {
    id: 'life-1', title: 'Mata Terakhir', category: 'life', level: 3, points: 30, turn: 1,
    setup: [[3, 3, 2], [4, 3, 2], [5, 3, 2], [3, 4, 2], [5, 4, 2], [3, 5, 2], [4, 5, 2], [5, 5, 2], [4, 4, 2],
      [2, 3, 1], [2, 4, 1], [2, 5, 1], [6, 3, 1], [6, 4, 1], [6, 5, 1], [3, 2, 1], [4, 2, 1], [5, 2, 1], [3, 6, 1], [4, 6, 1], [5, 6, 1]],
    targets: [p(4, 4)], hint: 'Kelompok dengan satu mata bisa ditangkap.',
    explanation: 'Hanya kelompok dengan dua mata yang hidup secara permanen.',
  },
];
