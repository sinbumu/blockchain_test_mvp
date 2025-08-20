#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")"/.. && pwd)"

echo "[wait] Ganache(8545) 대기..."
for i in {1..60}; do
  if curl -sf http://localhost:8545 >/dev/null; then echo "Ganache ready"; break; fi
  sleep 1
  if [ "$i" = "60" ]; then echo "Ganache가 준비되지 않았습니다" >&2; exit 1; fi
done

echo "[deploy] 하드햇 배포 스크립트(ephemeral 컨테이너) 실행"
docker run --rm \
  --network asset-exchange-net \
  -v "$ROOT_DIR":/app \
  -w /app/contract \
  node:20-alpine sh -lc "npm install && npx hardhat run scripts/deploy.ts --network local"

echo "[done] 주소 파일: contract/artifacts/addresses.json"


