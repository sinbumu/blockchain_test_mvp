SHELL := /bin/bash

# Detect docker compose v2 ("docker compose") or fallback to v1 ("docker-compose")
export COMPOSE := $(shell if docker compose version >/dev/null 2>&1; then echo "docker compose"; else echo "docker-compose"; fi)

.PHONY: up deploy seed migrate schema health dev-up test-contracts test-api test-api-e2e test-all

up:
	$(COMPOSE) up -d --build db adminer ganache

deploy:
	# 컨테이너 내부에서 실행하여 ganache 호스트명 해석 보장
	docker run --rm --network asset-exchange-net -v $(CURDIR)/hh:/work -w /work -e OPERATOR_PRIVATE_KEY=$${OPERATOR_PRIVATE_KEY} node:20 \
	 sh -lc "npm install && npx hardhat run scripts/deploy.js --network local | cat"

dev-up:
	$(COMPOSE) up -d --build

migrate:
	# API 컨테이너에서 마이그레이션 실행 (없으면 무시)
	$(COMPOSE) exec -T api sh -lc "npm install && npm run migration:run || true"

schema:
	# DB 네트워크/컨테이너 보장 후, API 없이 엔티티 기준으로 스키마 동기화 수행
	$(COMPOSE) up -d db
	docker run --rm --network asset-exchange-net -v $(CURDIR)/../api:/work -w /work node:20 \
	 sh -lc "npm install && npx ts-node ./node_modules/typeorm/cli.js schema:sync -d src/config/ormconfig.ts | cat"

seed: schema
	# 일회성 Postgres 클라이언트 컨테이너에서 시드 실행 (db 호스트 사용)
	docker run --rm --network asset-exchange-net -v $(CURDIR):/work -w /work postgres:16-alpine \
	 sh -lc "psql postgres://app:app@db:5432/app -f seed.sql || true"

health:
	curl -sf http://localhost:3000/api/token/addresses | jq .

# Hardhat contract tests (runs inside containerized Node with ganache network)
test-contracts:
	# Note: we are inside ops/, so mount ./hh
	docker run --rm --network asset-exchange-net -v $(CURDIR)/hh:/work -w /work node:20 \
	 sh -lc "npm install && npx hardhat test --network local | cat"

# API unit/integration tests
test-api:
	$(COMPOSE) exec -T api sh -lc "npm install && npm run test"

# API e2e tests
test-api-e2e:
	$(COMPOSE) exec -T api sh -lc "npm install && npm run test:e2e"

# All tests (requires up+deploy+seed and api/web running)
test-all: test-contracts test-api test-api-e2e


