# VANTA AI

**ONE AI. INFINITE POSSIBILITIES.** A self-hosted universal AI operating environment by **VANTA TECH**.

VANTA AI is a Progressive Web App (iOS, Android, Windows, macOS, tablets and browsers) with a FastAPI backend and MongoDB.
All core functionality is free to run on your own hardware. There are no mandatory paid AI APIs, subscriptions or Emergent services.

## Status: Phase One (foundation)
| Area | State |
|---|---|
| Homepage `/` (command centre) and Conversation `/chat`, two separate full screens | Done |
| Living guardian: 2.5D WebGL relief head with idle, listening, thinking, speaking and executing states | Done |
| Animated environment: smoke, particles, lightning, energy rings, neon currents, audio-reactive waveforms, electrical transitions | Done |
| Adaptive graphics (auto/low/medium/high, FPS-based downgrade) and reduced-motion | Done |
| Self-hosted email/password auth, sessions, password reset, roles, export, deletion | Done |
| Persistent conversation history | Done |
| AI replies | Need your own OpenAI-compatible engine (Ollama / llama.cpp / OmniRoute). Without one, VANTA says so honestly |
| Voice recognition / TTS, agents, tools, business OS, image generation | Planned: Phases Two to Five |
| Admin portal `/admin` (users, roles, system health, security log) | Foundation done |
| PWA: manifest, service worker, install, iPhone standalone and safe areas | Done |

## Repository layout
```
backend/            FastAPI API (core/, routers/, services/, models.py, scripts/)
frontend/           React PWA (src/fx = visual engine, src/pages, src/components)
frontend/public/assets/guardian   Guardian layers (colour, depth, glow/eye masks)
tools/              Offline asset pipeline (upscale + depth estimation) and the reference image
docs/               Architecture, deployment, costs and hardware
scripts/            install.sh, backup.sh, restore.sh
docker-compose.yml  Self-hosted stack (MongoDB, API, web, optional Ollama and Cloudflare Tunnel)
```

## Quick start (local development)
```bash
# Backend
cd backend && cp .env.example .env    # set MONGO_URL=mongodb://localhost:27017, COOKIE_SECURE=false, CORS_ORIGINS=http://localhost:3000
python -m venv .venv && . .venv/bin/activate && pip install -r requirements.prod.txt
uvicorn server:app --reload --port 8001
# Frontend
cd frontend && cp .env.example .env   # REACT_APP_BACKEND_URL=http://localhost:8001
yarn install && yarn start
```
Then register with your `ADMIN_EMAIL` to become the first administrator, or run `python -m scripts.create_admin you@example.com` (it asks for the password interactively; nothing is hardcoded).

## Self-hosted production
See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Short version: `scripts/install.sh`, then publish through Cloudflare Tunnel.

## Connecting an AI engine
Set these in `backend/.env`:
```
AI_PROVIDER_BASE_URL=http://<your-ai-host>:11434/v1   # Ollama; llama.cpp server: http://host:8080/v1
AI_DEFAULT_MODEL=llama3.2:3b
```
Any OpenAI-compatible gateway works, including OmniRoute (to be evaluated in Phase Two). Credentials stay on the server.

More: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/COSTS_AND_HARDWARE.md](docs/COSTS_AND_HARDWARE.md)
