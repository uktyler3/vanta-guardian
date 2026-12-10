#!/usr/bin/env bash
# One-time setup for a self-hosted VANTA AI server (Linux/macOS with Docker installed).
set -euo pipefail
cd "$(dirname "$0")/.."
command -v docker >/dev/null || { echo "Docker is required: https://docs.docker.com/get-docker/"; exit 1; }
[ -f .env ] || cp .env.example .env
[ -f backend/.env ] || cp backend/.env.example backend/.env
mkdir -p backups
echo "Edit .env and backend/.env, then press Enter to build and start."
read -r
PROFILES=""
read -rp "Run a local AI model with Ollama on this machine? [y/N] " ai
[[ "$ai" =~ ^[Yy]$ ]] && PROFILES="--profile ai"
docker compose $PROFILES up -d --build
if [ -n "$PROFILES" ]; then
  MODEL=$(grep -E '^AI_DEFAULT_MODEL=' backend/.env | cut -d= -f2 | tr -d '"')
  echo "Pulling model $MODEL (this can take a while)..."
  docker compose exec ollama ollama pull "$MODEL"
fi
echo "VANTA AI is running: frontend http://localhost:8080  API http://localhost:8001/api/health"
echo "Create the first admin: register with ADMIN_EMAIL, or run: docker compose exec backend python -m scripts.create_admin you@example.com"
