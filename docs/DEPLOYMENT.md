# Deployment (independent of Emergent)

Target layout:
| Domain | Serves |
|---|---|
| vantatech.nexus | VANTA TECH website (separate) |
| ai.vantatech.nexus | VANTA AI PWA (`frontend/build`) |
| admin.vantatech.nexus | The same build. `/admin` is protected server-side by role |
| api.vantatech.nexus | FastAPI backend |

## Option A: everything on your own computer or server (recommended start)
1. Install Docker and clone the repository.
2. Run `scripts/install.sh`. It copies the env templates, builds the images and can start Ollama and pull a model.
3. In Cloudflare Zero Trust (free plan), create a Tunnel and put its token in `.env` as `CLOUDFLARE_TUNNEL_TOKEN`.
   Then run `docker compose --profile tunnel up -d`. Add public hostnames:
   - `ai.vantatech.nexus` -> `http://frontend:80`
   - `admin.vantatech.nexus` -> `http://frontend:80`
   - `api.vantatech.nexus` -> `http://backend:8001`

   Do **not** add hostnames for MongoDB or Ollama. They stay on the private Docker network.
4. In `backend/.env` set `CORS_ORIGINS=https://ai.vantatech.nexus,https://admin.vantatech.nexus`,
   `COOKIE_DOMAIN=.vantatech.nexus`, `APP_URL=https://ai.vantatech.nexus`, then run `docker compose up -d`.
5. Register with `ADMIN_EMAIL` straight away, or use `docker compose exec backend python -m scripts.create_admin <email>`
   and set `ADMIN_AUTO_PROMOTE=false`.

## Option B: frontend on Cloudflare Pages (free tier)
- Build command: `yarn build`. Output directory: `build`. Root directory: `frontend`.
- Environment variable: `REACT_APP_BACKEND_URL=https://api.vantatech.nexus`.
- `public/_redirects` gives SPA routing and `public/_headers` sets the service worker and security headers.
- The backend still runs on your machine behind Cloudflare Tunnel (Option A, steps 3 to 5).

## HTTPS
Cloudflare terminates TLS for the tunnel hostnames. With your own reverse proxy (Caddy or nginx), use Let's Encrypt.
Session cookies are `Secure`, `HttpOnly` and `SameSite=Lax`.

## Backups
- `scripts/backup.sh` writes a gzip `mongodump` to `./backups` and keeps the 14 most recent. Schedule it with cron, e.g. `0 3 * * * /path/scripts/backup.sh`.
- `scripts/restore.sh backups/<file>.gz` restores after you type a confirmation.
- Copy `./backups` off-machine, for example to an external drive.

## Updating
`git pull && docker compose up -d --build`. Indexes are created automatically on start.

## Removing Emergent
- The repository has no Emergent runtime dependency.
- `backend/requirements.txt` is the development-environment snapshot. Production uses `backend/requirements.prod.txt`.
- No Emergent API keys or managed services are used.
