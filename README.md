# asset-exchange-dapp

> 사용한 언어/프레임워크/코딩스타일/개발환경 설명은 [설명.md](./설명.md)에 정리되어 있습니다.
> API 상세 명세는 [API_SPEC.md](./API_SPEC.md)를 참고하세요.

## 환경 변수 먼저 설정하기(필수)

최초 1회 아래 스크립트를 실행해 `api/.env`, `web/.env`을 자동 생성하세요.

```bash
chmod +x setting.sh
./setting.sh
```

- 생성 내용(기본값):
  - API: `DATABASE_URL`, `CHAIN_RPC`, `EXCHANGE_RATE`, `OPERATOR_PRIVATE_KEY`, `TOKEN_ADDRESS`, `GOVERNOR_ADDRESS`, `VAULT_ADDRESS`
  - Web: `VITE_API_BASE_URL`

## 구성요소

- ops
  - Hardhat 배포(`ops/hh`), 공용 `Makefile`, 시드(`ops/seed.sql`)
  - 시드는 다음 테이블을 항상 초기화: `users`, `wallets`, `point_balances`, `point_ledger`, `exchange_orders`, `onchain_txs`, `governance_proposals`
- contract: `GovernanceToken`, `MyGovernor`, `TimelockController`, `RedeemVault`
  - 배포 결과는 `contract/artifacts/addresses.json`
- api (NestJS)
  - Points/Exchange/Governance 모듈
  - 교환은 온체인 `RedeemVault.exchangeRate()`를 사용(거버넌스 반영)
  - 거버넌스: params/proposals/votes/state/queue/execute, 상태 가드와 `?await=1` 지원
- web (React + Vite + TypeScript + Tailwind)
  - Dashboard/Exchange/Governance/About
  - Dashboard Refresh 시 포인트/토큰 잔액 동시 갱신
  - Exchange 페이지에서도 Current Parameters 표시(환율/지연값)
  - Governance는 delegate→mine→propose 등 자동 진행/토스트 안내

## 실행 순서(요약)

1. 도커 데몬이 실행 중인지 확인합니다.
2. 루트에서 다음을 실행합니다:

   ```bash
   # (선택) 기존 리소스 정리 후 재시작하려면 먼저 전체 내립니다
   docker compose down -v

   ./setting.sh

   # 1) 인프라만 기동 (DB/Adminer/Ganache)
   make -C ops up

   # 2) 컨트랙트 배포 (Hardhat: Governor+Timelock+Vault 포함, Vault 소유권 타임락 이전)(ganache가 켜지게 잠깐 대기 필요)
   make -C ops deploy

   # 3) 시드 데이터 주입
   make -C ops seed

   # 4) 애플리케이션 기동 (API/Web)
   docker compose up -d api web
   ```

3. 준비되면 웹은 포트 5173, API는 포트 3000, Adminer는 포트 8080, Postgres는 포트 5432, Ganache는 포트 8545에서 확인할 수 있습니다.

### 추가 실행 가이드

- 주소 파일 경로: `contract/artifacts/addresses.json` (하드햇 배포가 생성/갱신, API가 자동 로드)
- Adminer 접속: `http://localhost:8080` (System: PostgreSQL, Server: db, User: app, Password: app, Database: app)
- 초기 데이터 시드:

  ```bash
  make -C ops up
  make -C ops deploy
  make -C ops migrate
  make -C ops seed
  make -C ops health
  ```

- 배포 검증:
  - Ganache 로그에서 트랜잭션 발생 확인
    ```bash
    docker compose logs ganache -n 200 | cat
    ```
  - API 주소 확인
    ```bash
    curl http://localhost:3000/api/token/addresses
    ```

  - 기대값: `GovernanceToken`, `RedeemVault`, `MyGovernor`, `TimelockController`가 모두 채워져 있어야 함

  - Ganache에서 트랜잭션 조회(JSON-RPC, 호스트에서)
    ```bash
    # 트랜잭션 상세
    curl -s -X POST http://localhost:8545 \
     -H 'Content-Type: application/json' \
     --data '{"jsonrpc":"2.0","method":"eth_getTransactionByHash","params":["<TX_HASH>"],"id":1}' | jq .

    # 트랜잭션 Receipt(로그/상태 포함)
    curl -s -X POST http://localhost:8545 \
     -H 'Content-Type: application/json' \
     --data '{"jsonrpc":"2.0","method":"eth_getTransactionReceipt","params":["<TX_HASH>"],"id":1}' | jq .
    ```
    - `<TX_HASH>`를 실제 조회할 해시로 교체하세요.
    - 반환값이 `null`이면 현재 Ganache 인스턴스 체인에 없는 트랜잭션이거나, Ganache 재시작으로 상태가 초기화된 경우입니다.

- 시연 시나리오(상세):
  0) 기본 확인
     - 웹 접속: `http://localhost:5173`
     - Dashboard 상단 Refresh로 포인트/토큰 잔액 확인(기본 포인트 10000, 토큰 0)
     - Exchange/ Governance 상단 Current Parameters에서 환율/지연값 확인(기본 환율 100)
  1) 포인트 부여(선택)
     - Dashboard의 Grant Points로 원하는 포인트 추가(예: 10000)
  2) Points → Token 교환(P2T)
     - Exchange에서 Points → Token 입력(예: 1000)
     - 온체인 환율 기준으로 토큰 발행(환율 100이면 10토큰, 200이면 5토큰)
  3) Token → Points 교환(T2P)
     - Exchange에서 Token → Points 입력(예: 10)
     - Vault에 `deposit`되고 API Listener가 `Deposited` 이벤트를 반영하여 포인트 적립(환율 100이면 1000포인트)
  4) 거버넌스(환율 변경)
     - Governance에서 Create Proposal: 프론트가 delegate→mine→propose 순으로 진행(토스트 안내)
     - Active가 되면 Vote(For) → 상태가 Succeeded가 될 때까지 자동 mine/대기
     - Queue → Execute 순으로 진행(버튼 앞서 자동 상태 확인/대기, 토스트 안내)
     - 실행 후 상단 Current Parameters Refresh로 환율 변경 확인
  5) 변경된 환율로 재교환 검증
     - Exchange에서 동일 포인트로 P2T 다시 실행, 발행 토큰 수가 바뀐 환율에 맞는지 확인

## 테스트 방법

- API 테스트(도커 컨테이너 내부에서 실행):

  ```bash
  # 인프라/배포/시드
  make -C ops up
  make -C ops deploy
  make -C ops seed

  # 컨트랙트 테스트(하드햇)
  make -C ops test-contracts

  # API 유닛/통합 테스트
  make -C ops test-api

  # API E2E 테스트
  make -C ops test-api-e2e

  # 한 번에 실행
  make -C ops test-all
  ```

## 환경 변수 정리

- 공통/참고 파일
  - 컨트랙트 배포 주소: `contract/artifacts/addresses.json` (contracts 배포 스크립트가 생성)
  - Web 환경: `web/.env` (예: `VITE_API_BASE_URL=http://localhost:3000`)
  - API 환경: 컨테이너에서는 `docker-compose.yml`의 환경변수 사용, 로컬 실행 시 `api/.env` 또는 쉘 환경변수 사용

- API
  - `DATABASE_URL`: Postgres 접속 문자열
    - 도커: `postgres://app:app@db:5432/app`
    - 로컬: `postgres://app:app@localhost:5432/app`
  - `CHAIN_RPC`: 체인 RPC URL (Ganache 컨테이너)
    - 기본: `http://ganache:8545`
  - `EXCHANGE_RATE`: 초기 참고값(기본 100). 교환은 항상 온체인 `RedeemVault.exchangeRate()`를 사용하므로, 거버넌스로 변경 시 즉시 반영됩니다.
  - `OPERATOR_PRIVATE_KEY`: 온체인 트랜잭션 전송에 사용할 운영자 프라이빗키
    - 권장: Ganache 계정의 프라이빗키로 교체(데모값 `0xabc...`는 자리표시자)
  - `TOKEN_ADDRESS`, `GOVERNOR_ADDRESS`, `VAULT_ADDRESS`: 선택 사항
    - 기본은 비워두어도 되며, `contract/artifacts/addresses.json`을 TokenService가 로드하여 사용

- Contract(선택)
  - `GANACHE_MNEMONIC`: Ganache 지갑 니모닉
    - 기본: `test test test test test test test test test test test junk`

- Web
  - `VITE_API_BASE_URL`: API 서버 베이스 URL
    - 예: `http://localhost:3000`
