# IFP user guide

MODERN GO ARENA has two dedicated Interactive Flat Panel modes: **Classroom** and **Tournament**. Both are designed for 16:9 landscape panels operated by touch, with no hover-only controls.

## When to use which mode

| Mode | Use case |
| --- | --- |
| **IFP Classroom** | Teacher-led lessons and guided practice. Adds turn lock and a teacher hint reveal. |
| **IFP Tournament** | Student vs student matches on the panel, with large clocks and minimal distractions. |

## Starting an IFP session

1. From **Home**, tap **Lawan Manusia** (or go directly to Setup).
2. In **Mode Permainan**, tap **Classroom Mode** or **Tournament Mode**.
3. Set board size, rules, komi, handicap, player names and clock (defaults: 9×9, Japanese, 6.5 komi, 10 minutes).
4. Tap **Mulai Pertandingan**.

The app switches to a fixed fullscreen-style layout with:

- A maximized board on the left (center area on narrower screens).
- Two large player cards on the right with live clocks and capture counts.
- A prominent turn indicator.
- A footer of large touch buttons.

## Fullscreen

Tap the top-bar **⛶ Fullscreen** button. The browser enters fullscreen mode; tap the same button again (or press `Esc`) to exit. This hides browser chrome and maximizes the board for the room.

## Large touch targets

Every footer button is at least 72×72px:

| Button | Function |
| --- | --- |
| ⏭ Pass | Pass the turn |
| ↶ Undo | Undo one move (disabled in online games) |
| ✦ Hint | Show engine-recommended moves on the board |
| 🔒 Kunci Giliran / 🔓 Buka Giliran | Classroom only — prevent students from placing stones |
| 👁 Lihat Petunjuk | Classroom only — reveal hints for the current position |
| 🏳 Menyerah | Resign |
| ✓ Selesaikan & Skor | End the game and score it |

The top bar also has **☰** (back to Home) and **↺ Pertandingan Baru** (new game setup).

## Classroom teaching workflow

1. Set up a demonstration position (or start an empty board).
2. Ask a student to place a stone; the turn indicator and highlighted player card show whose turn it is.
3. Use **Kunci Giliran** when you want to explain a position without accidental moves. The board ignores taps while locked; the footer button shows the unlocked label to restore play.
4. Tap **Lihat Petunjuk** to overlay engine-ranked candidate moves — useful for showing "why here?" after a student answers.
5. Use **Undo** to step back through alternatives, then continue.
6. Tap **Selesaikan & Skor** to demonstrate territory and scoring; the result card shows the winner and score.

> The hint overlay uses the same local engine as the AI levels, so it works offline — no internet required.

## Tournament workflow

1. Enter both student names in Setup (e.g. class vs class).
2. Choose the board size/time control required by your event.
3. Start the game and press **Fullscreen**.
4. Students alternate touching the board. Clocks run automatically for Fischer/byo-yomi time controls; with "none", clocks display elapsed-free remaining time and do not expire.
5. At the end, players agree on dead stones, tap **Selesaikan & Skor**, and record the result from the on-screen score card.
6. Use **↺ Pertandingan Baru** to queue the next pairing.

## Multi-touch and accuracy

- Board taps use `pointerdown` with `preventDefault()` to avoid scroll/zoom and ghost clicks.
- Repeated taps on the same intersection within 400ms are ignored (multi-touch guard).
- Stones are large SVG circles with clear black/white gradients and a last-move ring; coordinates can be hidden in IFP to reduce clutter.
- The board keeps a square aspect ratio and scales up to `min(100%, 100vh × 1.3)` so it fits landscape panels without overflow.

## Accessibility and preferences

- Language: set **Bahasa Indonesia** or **English** in Settings; IFP labels follow the same dictionary.
- Stone style (classic/glass/flat) and animations can be adjusted in Settings.
- Sound is synthesized with WebAudio; no speakers? Disable it in Settings.
- The layout is usable with mouse, touch, stylus or keyboard activation of focused buttons.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Fullscreen button does nothing | Browser may block fullscreen without a user gesture; tap the button directly (not via automation) and check browser permissions |
| Board taps ignored | Check whether **Kunci Giliran** is active (Classroom) or the game is finished |
| Clock not moving | Time control is set to "none", or it is an online game (server owns the clock) |
| Undo disabled | Online games and position at move 0 cannot undo |
| Buttons too small on a projector | Use the panel's native zoom or OS display scaling; the IFP buttons are already 72px minimum |

## Safety notes

- Chat exists only in online rooms and is restricted to a fixed safe phrase list; classroom IFP sessions are local by default and send nothing to a server.
- No student accounts or personal data are created. Progress stays in the device browser profile.
