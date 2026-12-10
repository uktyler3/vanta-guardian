#!/usr/bin/env bash
# Restores a backup created by backup.sh. Usage: scripts/restore.sh backups/vanta-YYYYmmdd-HHMMSS.gz
set -euo pipefail
cd "$(dirname "$0")/.."
FILE=${1:?Usage: scripts/restore.sh backups/<file>.gz}
DB=$(grep -E '^DB_NAME=' backend/.env | cut -d= -f2 | tr -d '"')
read -rp "This replaces the current '$DB' database with $FILE. Type RESTORE to continue: " ok
[ "$ok" = "RESTORE" ] || { echo "Cancelled."; exit 1; }
docker compose exec -T mongo mongorestore --drop --nsInclude "$DB.*" --archive="/backups/$(basename "$FILE")" --gzip
echo "Restore complete."
