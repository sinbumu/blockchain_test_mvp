#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "[1/3] Write api/.env"
mkdir -p "$ROOT_DIR/api"
cat > "$ROOT_DIR/api/.env" <<'ENV'
DATABASE_URL=postgres://app:app@db:5432/app
CHAIN_RPC=http://ganache:8545
EXCHANGE_RATE=100
# Ganache(HD) default mnemonic account(0) private key for test chains
# NOTE: 보안상 좋지 않지만 과제 편의를 위해 스크립트에 포함합니다.
# Hardhat/Ganache default first account private key (deployer/operator)
OPERATOR_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
TOKEN_ADDRESS=
GOVERNOR_ADDRESS=
VAULT_ADDRESS=
ENV

echo "[2/3] Write web/.env"
mkdir -p "$ROOT_DIR/web"
cat > "$ROOT_DIR/web/.env" <<'ENV'
VITE_API_BASE_URL=http://localhost:3000
ENV

echo "[3/3] Done. Next: docker-compose up -d --build"


