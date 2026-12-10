# Costs, licensing and hardware

## Recurring software cost: £0
| Component | Licence | Cost |
|---|---|---|
| React, Three.js, FastAPI, Motor, bcrypt | MIT / BSD / Apache-2.0 | Free |
| MongoDB Community 7 | SSPL (free to self-host, source-available) | Free. PostgreSQL could replace it later if you require an OSI licence |
| Ollama (MIT), llama.cpp (MIT) | Open source | Free |
| Fonts: Orbitron, Exo 2, Rajdhani (bundled locally via @fontsource) | SIL OFL | Free |
| Depth Anything V2 Small, EDSR (build-time only) | Apache-2.0 | Free |
| Cloudflare Tunnel and Pages | Free plan | Free within free-tier limits |

## Costs that remain
- **Domain renewal** for `vantatech.nexus`, paid to your registrar every year.
- **Electricity** for the machine running VANTA. A small PC idles at about 15–40 W. A GPU under load uses 150–350 W.
- **Hardware** you already own or buy once.
- **Optional paid integrations** (cloud AI providers, SMS and similar) are never required. Each needs your explicit approval.

## Hardware guide
| Capability | Minimum | Comfortable |
|---|---|---|
| App + API + database only | Any 2-core / 4 GB machine (Raspberry Pi 5 works) | 4-core / 8 GB |
| Local chat model (3B–4B, e.g. Llama 3.2 3B, Qwen 2.5 3B) | 8 GB RAM, CPU only (slow but usable) | 16 GB RAM or a 6 GB+ GPU |
| Local chat model (7B–8B) | 16 GB RAM | NVIDIA GPU with 8 GB+ VRAM, or Apple Silicon with 16 GB |
| Speech recognition (faster-whisper small) | 4-core CPU | Any modern GPU |
| Image generation (ComfyUI + SDXL) | NVIDIA GPU with 8 GB VRAM | 12 GB+ VRAM |

## Device limitations
- A PWA cannot freely control iOS or Android. Device and smart-home control will use official APIs (e.g. Home Assistant) or an optional local companion service.
- iPhone push notifications need iOS 16.4+ and the app added to the Home Screen.
- AI does not work offline unless a local model is reachable on your network. Only the cached app shell works offline.
