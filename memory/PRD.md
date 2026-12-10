# VANTA AI - PRD

## Original problem statement
VANTA AI by VANTA TECH: a self-hosted Universal AI Operating System delivered as a PWA. Its domains are ai.vantatech.nexus, api., and admin.
Two separate full-screen mobile screens must faithfully recreate the supplied reference: Home `/` (command centre) and Conversation `/chat`.
The living guardian must keep its original design. Requirements: zero mandatory paid services, no permanent Emergent dependency, open source,
GitHub-exportable, honest (no fabricated results). Development runs in six phases, each needing approval before the next.

## User choices
- Phase One approved. Self-hosted email/password auth (no Emergent auth). First admin: admin@vantatech.nexus, with no hardcoded password.
- Guardian: cut layers from the reference and build a 3D relief from them. Upscale with an open-source tool. Keep it modular so a .glb model can be swapped in later.
- No AI replies until the user's own server is connected (no Emergent LLM key).
- The whole environment is animated and reacts to state. Visual fidelity takes priority. Testing waits until the user approves the visuals.

## Architecture
- Backend: FastAPI (core/config, db, security, ratelimit; routers auth/account/conversations/system/admin; services ai_gateway/mailer/modules) + MongoDB.
- Frontend: React PWA. `src/fx` holds the Three.js engine: smoke-texture shader with domain warp, GPU particles, analytic holographic rings, aura,
  neck beam, depth-relief guardian with chrome environment, fresnel and armour currents, and UnrealBloom on medium/high quality.
  The Canvas lightning layer has a high-DPI core, a blurred bloom canvas and crackling regeneration. Waveforms react to the mic. Screen changes use an electrical transition.
- Assets: `tools/build_guardian_assets.py` upscales with Real-ESRGAN x4plus (ONNX, BSD-3), estimates depth with Depth Anything V2 Small, and writes the masks and icons.
  The smoke plate (`public/assets/fx/smoke.webp`) was generated once and is stored locally.
- Deployment: Dockerfiles, docker-compose (mongo, backend, frontend, optional ollama and cloudflared), env templates,
  install/backup/restore scripts, and docs (ARCHITECTURE, DEPLOYMENT, COSTS_AND_HARDWARE).

## Implemented (2026-12-10)
- Phase One foundation: both screens, guardian with 5 states, adaptive quality and reduced motion, PWA (manifest, SW, iOS standalone).
- Auth: register, login, logout, me, forgot and reset (SMTP optional; without it the link is logged), login lockout, rate limiting, audit log.
- Account: profile, preferences, activity, JSON export, deletion. Admin: overview, users (role and status), audit log.
- Conversations are persisted. The AI gateway is OpenAI-compatible and configured by env. An honest notice is stored when no engine is connected.
- Sections registry with honest status (available / planned + phase / requirements).
- Visual upgrade pass: Real-ESRGAN guardian, bloom, smoke plate, analytic rings, cinematic lightning.

## Pending
- Waiting for the user's approval of the visuals. The testing agent has not been run yet, at the user's request.
- P0 (Phase Two): OmniRoute evaluation (licence, security, API), local Ollama/llama.cpp connection, faster-whisper STT, Piper TTS, basic memory.
- P1 (Phase Three): orchestration engine, tools, files (object storage), research, workflows, scheduler.
- P2: business OS (Phase Four), creative, dev and device integrations (Phase Five), full admin and security hardening (Phase Six), push notifications (VAPID).
