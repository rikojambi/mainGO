# Installing MODERN GO ARENA on Windows

This guide covers a fresh Windows 11 / Windows 10 installation for development or local school use.

## 1. Install Node.js

1. Download the **LTS** installer from <https://nodejs.org/>.
2. Run the installer with default options. Make sure **"Add to PATH"** is selected.
3. Open a new **PowerShell** or **Command Prompt** and verify:

```powershell
node --version
npm --version
```

The project is known to work with Node 24.x and npm 12.x. Node 20 LTS or newer also works.

## 2. Get the project

If you received a folder, copy it to a convenient path, for example:

```
C:\Users\You\Documents\modern-go-arena
```

If it is a Git repository:

```powershell
git clone <repository-url> modern-go-arena
cd modern-go-arena
```

Avoid paths containing `#`, `%`, or non-ASCII characters if you plan to deploy with a web server later.

## 3. Install dependencies

```powershell
npm install
```

This downloads React, Vite, Tailwind, TypeScript, Vitest, Playwright and the WebSocket server dependencies. It may take a few minutes on first run.

## 4. First run

```powershell
npm run dev
```

Two servers start in the same terminal:

- Web app: <http://localhost:5173>
- Online room server: `ws://localhost:8787/ws` (health check: <http://localhost:8787/health>)

Open <http://localhost:5173> in Chrome, Edge, or Firefox.

> **Windows Firewall:** the first time the room server starts, Windows may ask for network permission. Allow it if you want other devices on the same network to join online rooms.

## 5. Production build (optional)

```powershell
npm run build
npm run preview
```

`npm run build` type-checks the strict TypeScript code and writes the static site into `dist/`. `npm run preview` serves that build locally.

For online play with a production build, run the room server separately:

```powershell
npm run start:server
```

## 6. Install as a PWA / app

After opening the site over `http://localhost` or HTTPS:

- **Chrome / Edge:** click the install icon in the address bar, or use **Settings → Apps → Install this site as an app**.
- The app then opens in its own window and works offline for play, training, puzzles and history. Online rooms still require the WebSocket server.

> The Service Worker only registers in production builds (`npm run build` + `npm run preview` or a real HTTPS host), not in `npm run dev`.

## 7. Run tests

```powershell
npm test
npm run test:e2e
```

The first Playwright run may need browsers:

```powershell
npx playwright install chromium
```

## 8. Troubleshooting

| Problem | Fix |
| --- | --- |
| `node` is not recognized | Reinstall Node with "Add to PATH", then reopen the terminal |
| Port 5173 already in use | Stop the other app, or run `npx vite --port 5174` |
| Port 8787 already in use | Set `PORT=8790` before `npm run start:server`, and update the proxy in `vite.config.ts` if developing |
| `npm install` fails with script errors | Run PowerShell as Administrator and retry, or delete `node_modules` and `package-lock.json`, then retry |
| Online room shows "Terputus" | Make sure `npm run dev` (or `npm run start:server`) is running and <http://localhost:8787/health> returns `{"ok":true,...}` |
| PWA install icon missing | Use a production build over HTTPS or localhost; the dev server intentionally does not register the Service Worker |

## 9. Uninstall

Stop the running servers (`Ctrl+C` in each terminal) and delete the project folder. All application data (settings, profile, saved games) lives in the browser's IndexedDB for that origin; clearing site data removes it.
