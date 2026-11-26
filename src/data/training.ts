import { idx } from '../engine/board';
import type { Color, Stone } from '../engine';

export interface Lesson {
  id: string;
  title: string;
  subtitle: string;
  explanation: string;
  hint: string;
  setup: Array<[number, number, Stone]>;
  turn: Color;
  targets: number[];
  targetNote: string;
  success: string;
  /** Scripted setup moves replayed before the learner moves (used for ko). */
  script?: Array<[number, number]>;
}

const p = (x: number, y: number) => idx(9, x, y);

export const lessons: Lesson[] = [
  {
    id: 'board',
    title: 'Pengenalan Papan',
    subtitle: '19 garis, 361 titik persilangan',
    explanation: 'Papan Go terdiri dari garis horizontal dan vertikal. Batu diletakkan di persilangan, bukan di dalam kotak. Mulai dengan sudut terdekat.',
    hint: 'Sentuh persilangan di sudut kiri atas.',
    setup: [],
    turn: 1,
    targets: [p(0, 0), p(1, 0), p(0, 1)],
    targetNote: 'Salah satu sudut papan.',
    success: 'Tepat! Batu diletakkan di persilangan.',
  },
  {
    id: 'placement',
    title: 'Penempatan Batu',
    subtitle: 'Satu batu per giliran',
    explanation: 'Hitam dan putih bergantian. Setelah diletakkan, batu tidak bisa dipindahkan. Coba pasang batu di titik yang berdekatan dengan batu Hitam.',
    hint: 'Pilih persilangan yang bersentuhan langsung dengan batu Hitam.',
    setup: [[4, 4, 1]],
    turn: 1,
    targets: [p(3, 4), p(5, 4), p(4, 3), p(4, 5)],
    targetNote: 'Empat tetangga langsung dari titik pusat.',
    success: 'Benar! Batu baru terhubung dengan kelompok.',
  },
  {
    id: 'liberty',
    title: 'Liberty (Nafas)',
    subtitle: 'Setiap kelompok butuh ruang',
    explanation: 'Liberty adalah titik kosong yang bersentuhan langsung dengan sebuah kelompok. Batu putih hanya punya satu liberty. Isi liberty terakhir untuk menangkapnya.',
    hint: 'Lihat titik kosong di sebelah kiri batu putih.',
    setup: [[4, 4, 2], [5, 4, 1], [4, 5, 1], [4, 3, 1]],
    turn: 1,
    targets: [p(3, 4)],
    targetNote: 'Liberty terakhir kelompok putih.',
    success: 'Liberty habis — batu putih tertangkap!',
  },
  {
    id: 'capture',
    title: 'Menangkap Kelompok',
    subtitle: 'Kelompok tanpa liberty hilang',
    explanation: 'Batu-batu yang terhubung membentuk satu kelompok. Mereka ditangkap bersama-sama saat tidak punya liberty sama sekali. Tutup liberty terakhir kelompok putih.',
    hint: 'Kedua batu putih berbagi satu liberty di kanan.',
    setup: [[3, 4, 2], [3, 5, 2], [2, 4, 1], [2, 5, 1], [3, 3, 1], [4, 4, 1], [4, 5, 1], [3, 6, 1]],
    turn: 1,
    targets: [p(4, 4), p(4, 5)],
    targetNote: 'Dua titik yang mengelilingi kelompok.',
    success: 'Kedua batu tertangkap sekaligus.',
  },
  {
    id: 'groups',
    title: 'Kelompok Batu',
    subtitle: 'Hubungkan batu Anda',
    explanation: 'Batu yang bersentuhan langsung menjadi satu kelompok dan berbagi liberty. Hubungkan dua batu Hitam agar saling melindungi.',
    hint: 'Letakkan batu di antara kedua batu Hitam.',
    setup: [[2, 4, 1], [6, 4, 1]],
    turn: 1,
    targets: [p(3, 4), p(4, 4), p(5, 4)],
    targetNote: 'Jalur penghubung kedua batu.',
    success: 'Sekarang ketiga batu menjadi satu kelompok yang kuat.',
  },
  {
    id: 'territory',
    title: 'Wilayah (Territory)',
    subtitle: 'Kosong yang dikelilingi',
    explanation: 'Titik kosong yang dikelilingi satu warna dihitung sebagai wilayah. Hitam sudah mengepung area kecil di tengah. Amankan titik di dalamnya.',
    hint: 'Pilih titik kosong di tengah lingkaran Hitam.',
    setup: [[3, 3, 1], [4, 3, 1], [5, 3, 1], [3, 4, 1], [5, 4, 1], [3, 5, 1], [4, 5, 1], [5, 5, 1]],
    turn: 1,
    targets: [p(4, 4)],
    targetNote: 'Titik pusat wilayah Hitam.',
    success: 'Itu adalah wilayah Hitam.',
  },
  {
    id: 'ko',
    title: 'Aturan Ko',
    subtitle: 'Dilarang mengulang posisi',
    explanation: 'Setelah satu batu tertangkap, lawan tidak boleh langsung membalas dengan posisi papan yang sama persis. Coba langkah ko di bawah — engine akan menolaknya.',
    hint: 'Sentuh titik yang baru saja dikosongkan putih.',
    setup: [[1, 2, 1], [2, 1, 1], [3, 2, 1], [2, 2, 1], [1, 3, 2], [3, 3, 2], [2, 4, 2]],
    turn: 1,
    script: [[2, 3]],
    targets: [p(2, 2)],
    targetNote: 'Titik ko yang dilarang untuk Hitam.',
    success: 'Tepat! Aturan ko mencegah pengulangan posisi.',
  },
  {
    id: 'opening',
    title: 'Strategi Pembukaan',
    subtitle: 'Mulai dari sudut',
    explanation: 'Sudut lebih mudah diamankan karena dua sisi papan bertindak sebagai tembok. Titik bintang (star point) adalah langkah pembuka yang umum.',
    hint: 'Sentuh titik bintang di sudut kiri atas (3,3).',
    setup: [],
    turn: 1,
    targets: [p(3, 3), p(5, 5)],
    targetNote: 'Titik bintang / sudut.',
    success: 'Pembukaan yang baik! Sudut memberi pengaruh besar.',
  },
  {
    id: 'middle',
    title: 'Strategi Tengah',
    subtitle: 'Serang dan pertahankan',
    explanation: 'Saat kelompok lawan hanya punya satu liberty (atari), Anda bisa menangkapnya. Sebalumnya, perkuat kelompok Anda yang terancam.',
    hint: 'Kelompok putih di tengah tinggal satu liberty: titik (5,4).',
    setup: [[4, 4, 2], [4, 3, 1], [4, 5, 1], [3, 4, 1], [5, 3, 1]],
    turn: 1,
    targets: [p(5, 4)],
    targetNote: 'Liberty terakhir kelompok putih.',
    success: 'Atari berhasil! Kelompok putih tertangkap.',
  },
  {
    id: 'endgame',
    title: 'Strategi Akhir',
    subtitle: 'Ambil wilayah perbatasan',
    explanation: 'Di akhir permainan, titik perbatasan antara wilayah hitam dan putih bernilai satu poin. Amankan titik perbatasan di dekat batu Hitam.',
    hint: 'Pilih titik kosong tepat di samping batu Hitam.',
    setup: [[4, 4, 1], [6, 4, 2]],
    turn: 1,
    targets: [p(5, 4), p(3, 4), p(4, 3), p(4, 5)],
    targetNote: 'Titik perbatasan (sentuhan langsung).',
    success: 'Langkah endgame yang tepat.',
  },
  {
    id: 'life',
    title: 'Hidup & Mati Kelompok',
    subtitle: 'Mata (eye) menentukan hidup',
    explanation: 'Kelompok dengan dua mata tidak bisa ditangkap. Kelompok bermata satu rentan. Tutup mata terakhir kelompok putih untuk menangkapnya.',
    hint: 'Liberty terakhir ada di dalam bentuk mata putih.',
    setup: [[3, 3, 2], [4, 3, 2], [5, 3, 2], [3, 4, 2], [5, 4, 2], [3, 5, 2], [4, 5, 2], [5, 5, 2], [4, 4, 2],
      [2, 3, 1], [2, 4, 1], [2, 5, 1], [6, 3, 1], [6, 4, 1], [6, 5, 1], [3, 2, 1], [4, 2, 1], [5, 2, 1], [3, 6, 1], [4, 6, 1], [5, 6, 1]],
    turn: 1,
    targets: [p(4, 4)],
    targetNote: 'Mata putih yang tinggal satu.',
    success: 'Kelompok tanpa dua mata tertangkap.',
  },
];
