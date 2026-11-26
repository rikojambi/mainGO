# Deployment guide

MODERN GO ARENA is a static PWA plus a small Node WebSocket server. Deploy the two pieces separately.

## 1. Build the static site

```bash
npm ci
npm run build
```

Output is in `dist/`. It contains `index.html`, hashed JS/CSS assets, `manifest.webmanifest`, `icon.svg` and `sw.js`.

## 2. Static hosting

Any host that serves files over HTTPS works: Netlify, Vercel, GitHub Pages, Cloudflare Pages, nginx, IIS, or a school intranet web server.

- **SPA fallback:** configure the host to serve `index.html` for unknown paths (the app uses in-app navigation, not URL routes, but this avoids 404s on refresh if routes are added later).
- **HTTPS is required** for Service Worker registration except on `localhost`.
- **Cache headers:** serve `sw.js` with `Cache-Control: no-cache` so updates are picked up. Hashed assets can be cached immutably.

Example nginx configuration:

```nginx
server {
  listen 443 ssl;
  server_name go.school.example;
  root /var/www/modern-go-arena/dist;
  index index.html;

  location = /sw.js { add_header Cache-Control "no-cache"; }
  location /assets/ { add_header Cache-Control "public, max-age=31536000, immutable"; }
  location / { try_files $uri $uri/ /index.html; }

  # WebSocket proxy for online rooms
  location /ws/ {
    proxy_pass http://127.0.0.1:8787;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_read_timeout 3600s;
  }
  location /health { proxy_pass http://127.0.0.1:8787/health; }
}
```

When hosting the static site and the WebSocket server on the same origin via `/ws`, no client changes are needed — `OnlineClient` always connects to `${location.host}/ws`.

## 3. Running the room server

```bash
PORT=8787 npm run start:server
```

On Windows PowerShell:

```powershell
$env:PORT = 8787
npm run start:server
```

Run it as a managed service in production (systemd, PM2, Windows Service, Docker). The server is stateless between restarts except for in-memory rooms; restarting clears active rooms but clients reconnect automatically to their remaining peers.

### Process manager example (PM2)

```bash
pm2 start "npm run start:server" --name go-rooms
pm2 save
```

### systemd example

```ini
[Unit]
Description=Modern Go Arena room server
After=network.target

[Service]
WorkingDirectory=/opt/modern-go-arena
ExecStart=/usr/bin/node node_modules/tsx/dist/cli.mjs server/index.ts
Restart=always
Environment=PORT=8787

[Install]
WantedBy=multi-user.target
```

## 4. Separate-origin WebSocket

If the WebSocket server runs on a different origin, update `socketUrl()` in `src/services/online.ts` to point to it, e.g. `wss://rooms.example.com/ws`, then rebuild. Ensure CORS/origin policies on your proxy allow the upgrade.

## 5. PWA checklist

- [ ] Site served over HTTPS (or localhost).
- [ ] `manifest.webmanifest` and `icon.svg` accessible at the root.
- [ ] `sw.js` accessible and not cache-blocked.
- [ ] Service Worker registers only in production (`import.meta.env.PROD`).
- [ ] Offline check: load the site, go offline, restart the tab — Home, Training, Puzzles, History and local play still work.
- [ ] Online rooms require the WebSocket server; the UI shows connection/reconnecting state.

## 6. Firewall and school network

- Allow outbound/inbound TCP on the room server port (8787 by default) from client devices, or proxy WebSocket through the existing HTTPS host as shown above.
- No student data is sent to the server except: display name, room code, moves, clock state, and the fixed safe chat phrases. Profile/XP/ELO remain local to each browser.
- Rooms are ephemeral; nothing is written to disk by the server.

## 7. Updates

1. Pull/copy the new source.
2. `npm ci && npm run build`.
3. Replace `dist/` atomically (rename old directory, move new one in).
4. Restart the room server if `server/index.ts` changed.
5. Clients pick up the new Service Worker on next reload (the worker uses a cache-busting version string in `public/sw.js`; bump it when changing cached assets).

## 8. Verification after deployment

- <https://your-host/> loads with no console errors.
- Browser Application tab shows an installed manifest and an active Service Worker.
- Create a room on one device and join from another using the 6-character code.
- <https://your-host/health> (proxied) returns `{"ok":true,...}`.
- Build and tests: `npm run build`, `npm test`, `npm run test:e2e`.
