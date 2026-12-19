set -eu
python3 -m zipfile -e Forge-beta.zip .
npm test
