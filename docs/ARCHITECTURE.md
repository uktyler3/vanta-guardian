# Architecture

```
 Browser / installed PWA (ai.vantatech.nexus)            admin portal (/admin, deployable at admin.vantatech.nexus)
   React 19 + Three.js visual engine + service worker
            | HTTPS, httpOnly session cookie
            v
 FastAPI API (api.vantatech.nexus)  -- rate limiting, security headers, audit log
   routers/: auth, account, conversations, system, admin
   services/: ai_gateway (OpenAI-compatible), mailer (SMTP), modules registry
            |                          |
            v                          v
       MongoDB (private network)   AI engine you host: Ollama / llama.cpp / OmniRoute / LiteLLM
```

## Backend modules
- `core/config.py`: all settings come from environment variables.
- `core/security.py`: bcrypt hashing (cost 12), random 256-bit session tokens stored only as SHA-256 hashes,
  `get_current_user`, `require_admin` (server-side role check), audit logging.
- `core/ratelimit.py`: per-IP sliding window (general and auth-specific). Swap in Redis to scale out.
- `services/ai_gateway.py`: a single OpenAI-compatible client. Changing provider is configuration only.
  It never fabricates replies: if the engine is missing or down, a `notice` message is stored instead.
- `services/modules.py`: honest status registry for every navigation section (available / needs configuration / planned).

## Data model (MongoDB, `core/db.py` creates the indexes on boot and acts as the migration)
| Collection | Key fields |
|---|---|
| users | `_id`, email (unique), name, password_hash, role (user/admin), account_type (personal/business), status, preferences |
| sessions | `_id` = sha256(token), user_id, expires_at (TTL), ip, user_agent |
| password_resets | `_id` = sha256(token), user_id, expires_at (TTL, 1h), used |
| login_attempts | `_id` = ip:email, count, locked_until (5 failures = 15 min lock) |
| workspaces | owner_id, name, type, members[{user_id, role}] (enterprise-ready) |
| conversations | user_id, workspace_id, title, message_count, updated_at |
| messages | conversation_id, user_id, role (user/assistant/system), kind (text/notice), content, blocks[], meta |
| audit_logs | user_id, action, ip, meta, created_at |

Every query on user data filters by `user_id`, so users are isolated from each other.

## Frontend visual engine (`frontend/src/fx`)
- `vantaStore.js`: one live state (idle, listening, thinking, speaking, executing) plus energy, audio level, anchor and quality.
- `engine/VantaEngine.js`: a single WebGL renderer for the smoke shader background, GPU particles, energy rings, aura,
  neck beam and the guardian. Energy rises quickly during activity and eases back to idle.
- `engine/GuardianRelief.js`: the reference head is rendered as a depth-displaced mesh with derived normals. It has moving
  specular reflections, a metallic sweep, currents flowing along the armour glow mask, reactive eyes and a speaking jaw pulse.
  `guardianMotion.js` drives head rotation, tilt, breathing and per-state behaviour.
- `engine/GuardianModel.js`: a drop-in `.glb` loader with the same interface (`REACT_APP_GUARDIAN_MODEL_URL`), for a future full 3D head.
- `LightningLayer.jsx`: procedural branching lightning (Canvas 2D). Its spawn rate follows energy and voice level.
- `Waveform.jsx`: live microphone spectrum when listening, otherwise energy-driven.
- `ElectricTransition.jsx`: a lightning flash between screens.
- Quality: `auto` detects device class and downgrades when FPS stays below 38. `low` and reduced motion disable heavy effects.
  Rendering pauses when the tab is hidden.

## Guardian asset pipeline (`tools/`)
`python tools/build_guardian_assets.py` (dependencies in `tools/requirements-assets.txt`) crops the head from the reference.
It then upscales it 4x with EDSR (OpenCV, Apache-2.0), estimates depth with Depth Anything V2 Small (ONNX, Apache-2.0),
and writes `head_color.webp`, `head_depth.png`, `head_masks.png` (R = glow lines, G = eyes, B = alpha) and the app icons.
Model files are not committed. Download them with the URLs at the top of the script's usage notes.
