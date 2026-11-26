# Running MODERN GO ARENA

## Starting the app

Development (web + room server together):

```bash
npm run dev
```

Production locally:

```bash
npm run build
npm run preview
npm run start:server   # only needed for online rooms
```

Then open <http://localhost:5173> (dev) or the URL printed by `vite preview`.

The app has no login. Settings, profile and saved games are stored locally in IndexedDB (with `localStorage` fallback), so each browser profile has its own data.

---

## Navigation

- On phones/tablets: bottom navigation bar.
- On laptops/tablets ≥ 1024px: left vertical icon rail.
- The header shows level, XP and ELO; tap the logo to return home.

---

## Playing a game

1. From **Home**, choose **Lawan Komputer** (AI), **Lawan Manusia** (local/online/IFP), or continue a saved game with **Lanjutkan Pertandingan**.
2. On the **Setup** screen choose:
   - Mode: computer, local, online, IFP Classroom, IFP Tournament.
   - Board: 9×9, 13×13 or 19×19.
   - Rules: Japanese (territory) or Chinese (area); simple ko or superko.
   - Komi slider and handicap (0–9, standard star-point placement).
   - AI level and optional GTP URL (computer mode).
   - Player names (human modes).
   - Time control: none, Fischer (main + increment) or byo-yomi (periods).
3. Tap **Mulai Pertandingan**.

### Game screen controls

| Control | Behavior |
| --- | --- |
| Board intersections | Place a stone for the current player |
| Pass | Pass; two consecutive passes end the game |
| Undo / Redo | Move the history cursor (AI undo removes a full turn; disabled in online games) |
| Hint | Show ranked candidate moves with reasons |
| Quality | Analyze the last move against engine recommendation |
| Liberty / Territory / Group | Toggle smart board overlays |
| Resign | Resign the current player |
| Mark dead / Finish & score | Mark dead stones, then compute the result |
| History / Hints / Analysis tabs | Replay moves, read hints, read game review |
| Export SGF / Save / Screenshot / Share | Available when the game is finished |
| Menu | Return home (disconnects online room) |

Scoring phase: tap **Tandai Mati** to toggle dead stones, then **Selesaikan & Skor**. If you skip marking, the app uses a dead-stone heuristic. The result panel shows winner, margin, area/territory counts and review grade.

---

## Online multiplayer

1. Start the room server (`npm run dev` includes it; otherwise `npm run start:server`).
2. In Setup choose **Multiplayer Online**, then:
   - **Create room** to get a 6-character code, or
   - enter a friend's code and tap **Gabung Room**.
3. Share the code. The creator is Black; the joiner is White.
4. Moves are validated by the server. If a player is disconnected, the client reconnects automatically using a token stored in `sessionStorage`; use **Ulang Pertandingan** for a rematch.
5. Chat is restricted to a fixed safe phrase list (no free text) for classroom safety.

Health check: <http://localhost:8787/health> returns `{"ok":true,"rooms":N}`.

---

## IFP mode

See [IFP guide](ifp-guide.md) for classroom and tournament workflows. In short: select **Classroom Mode** or **Tournament Mode** in Setup, start the game, and use the large on-screen buttons. **Fullscreen** is on the top bar; Classroom adds **Kunci Giliran** (turn lock) and a teacher hint button.

---

## Training & puzzles

- **Training Academy**: 11 lessons. Each has an explanation, a live 9×9 board, a hint toggle (highlights target points), and completion XP. The ko lesson replays a setup move; you demonstrate understanding by trying the illegal ko recapture, which is correctly rejected.
- **Puzzle Challenge**: 6 puzzles. Solve by playing the target move; capture/life puzzles also require an actual capture. Correct solutions award XP and are recorded in badges.

---

## Leaderboard & profile

- **Papan Peringkat** shows local player stats (ELO, XP, level, wins, losses, win rate), badges, daily challenge progress, and a local match table.
- Class, school and online tabs show an explicit empty state until tournament participants are connected; no fabricated rankings are displayed.
- Disable leaderboard and analytics in **Pengaturan → Privasi**.

---

## Settings

| Setting | Options |
| --- | --- |
| Language | Bahasa Indonesia / English |
| Theme | Dark / Light / Wood |
| Stone style | Classic / Glass / Flat |
| Sound, animation, coordinates | On/off |
| Hint count | 1–5 candidates |
| GTP engine URL | `ws://...` or empty (use local engine). Expert level uses it when available, otherwise falls back locally |
| Privacy | Leaderboard, analytics, autosave toggles |

All changes persist immediately.

---

## SGF, screenshots and sharing

- Import: **Riwayat Pertandingan → Impor SGF** (`.sgf` or text file).
- Export: finished game panel or History card → **Ekspor SGF** (downloads `application/x-go-sgf`).
- Screenshot: finished game panel → **Simpan Gambar** renders the SVG board to a 1400px PNG.
- Share: **Bagikan** uses the Web Share API, falling back to clipboard.

---

## Data recovery

Games autosave after every move to IndexedDB under the `last` key. Home shows **Lanjutkan Pertandingan** when a snapshot exists. History lists manually saved games (`game:<timestamp>`). Clearing browser site data removes all local progress; there is no cloud account.
