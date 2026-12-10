#!/usr/bin/env bash
# Creates a compressed MongoDB backup in ./backups (keep 14 most recent).
set -euo pipefail
cd "$(dirname "$0")/.."
DB=$(grep -E '^DB_NAME=' backend/.env | cut -d= -f2 | tr -d '"')
STAMP=$(date +%Y%m%d-%H%M%S)
docker compose exec -T mongo mongodump --db "$DB" --archive="/backups/vanta-$STAMP.gz" --gzip
ls -1t backups/vanta-*.gz | tail -n +15 | xargs -r rm --
echo "Backup written: backups/vanta-$STAMP.gz"
