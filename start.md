# 일단 큰 틀을 제시하고 전체 구조부터 정리
---
---
---
---
---
README.md 초기 조건 포함+
위 조건으로 블록체인 Dapp요소가 포함된 재화 교환 서비스를 만들거야.
다음 추가 조건을 포함해서 고려해줘
1. 작성한 코드가 실행 가능해야 함 : 도커 컴포즈 형태로 컨테이너들을 실행시키고 그 환경에서 돌도록 할거야
2. node.js의 Nest.js 프레임워크로 api서버를 만들거고, Dapp관련된 요소는 해당 api서버에서 web3.js로 처리하려고 함
3. web2 기반의 포인트 재화를 관리하기 위한 저장소는 rdb컨테이너를 키고 사용하려고 함
4. 블록체인 노드 부분은 테스트 환경에서는 ganache를 사용하려고 함. 데브,프로드 케이스는 환경변수로 해당하는 환경에 대한 노드주소를 넣을 수 있게만 해두고 실제 시연용으로 구현은 X
5. 컨트랙트도 과제기 때문에 이 저장소에 /contract 경로를 만들고 원본파일을 보관할 거임.
6. 프론트앤드 부분은 React로 간단하게 생성할 예정
7. 위 6가지 추가조건에 대해 문제가 있거나 더 좋은방법이 있어 보인다면 제안 해줘

우선은 디테일한 코드가 아니라 위 조건으로 전체 설계구조 정리를 하자
---
---
---
---
---
# 1차 생성

좋아요! 주신 조건을 그대로 반영해서 “재화(포인트) ↔ 토큰” 교환 DApp의 **전체 설계 구조**를 먼저 깔끔하게 잡아볼게요. (코드는 나중 단계에서 충분히 붙일 수 있게 모듈/디렉터리/엔드포인트까지 구체화했습니다.)

# 전체 아키텍처 개요

* **Frontend (React)**: 데모용 단일 페이지 앱. 포인트/토큰 잔액 조회, 교환(양방향), 거버넌스(제안/투표) 기능을 전부 API 경유로 호출.
* **API (NestJS + web3.js)**:

  * 포인트의 단일 소스 오브 트루스(SoT).
  * 교환 비율 적용/검증, 포인트 원장 기록.
  * 블록체인 트랜잭션 실행(배포/민팅/번/거버넌스 제안·투표).
  * (옵션) 이벤트 리스너: 온체인 이벤트를 구독해 오프체인 포인트 반영.
* **DB (PostgreSQL)**: 사용자/지갑, 포인트 잔액 & 원장, 교환 주문, 온체인 트랜잭션 로그.
* **Contracts (Hardhat + OpenZeppelin, /contract)**:

  * `GovernanceToken` (ERC20Votes, Permit, AccessControl)
  * `Governor` + `Timelock` (OpenZeppelin Governor 조합)
  * `RedeemVault`(옵션): 토큰→포인트 교환 시 입금 이벤트를 발생시키는 보관소
* **Chain Node**: 로컬은 **Ganache**(요청하신 대로). Dev/Prod는 RPC URL만 환경변수로 주입.
* **Docker Compose**: `frontend`, `api`, `db`, `ganache`, `contracts(deployer)` 등 컨테이너 오케스트레이션.

---

# 교환(Exchange) 설계

## 고정 비율

* `EXCHANGE_RATE`를 환경변수로 관리 (예: **1 토큰 = 100 포인트**).
* 백엔드가 비율을 적용해 포인트 차감/적립 또는 온체인 민팅/번을 트리거.

## 플로우 A: 포인트 → 토큰 (오프체인 → 온체인)

1. 사용자가 UI에서 “포인트 X 사용해 토큰 Y 받기” 요청
2. **API**:

   * 포인트 잔액 확인 및 차감 (DB 트랜잭션 + 원장 기록)
   * 운영자 키(ENV)로 `GovernanceToken.mint(userAddress, Y)` 전송
   * 온체인 Tx 해시를 **트랜잭션 로그**에 저장 및 원장과 연결
3. **응답**: 최신 포인트/토큰 잔액, Tx 해시

> 단순·명확하고 시연이 쉬움. 오프체인(포인트) SoT가 API이므로 일관성 보장.

## 플로우 B: 토큰 → 포인트 (온체인 → 오프체인)

두 가지 중 택1 (혹은 둘 다 지원):

### (권장) RedeemVault 이벤트 기반

1. 사용자가 UI에서 “토큰 Y를 포인트 X로 교환” 선택
2. **API**가 유저 대신(또는 유저 서명 기반) `approve(RedeemVault, Y)` → `RedeemVault.deposit(Y)` 트랜잭션 전송
3. **RedeemVault**가 `Deposited(user, Y, expectedPoints)` 이벤트 발생
4. **API 이벤트 리스너**가 이벤트를 구독, 오프체인 포인트 적립(DB 원장 반영)
5. 응답/알림: 최신 포인트/토큰 잔액

### (간단) 서버 주도 번(burn) 방식

* 사용자가 UI에서 “토큰 Y를 포인트로” 클릭
* **API**가 `permit`(ERC20Permit) 또는 `approve` 후 `burnFrom(user, Y)` 실행
* **API**가 포인트 X 적립(DB)
* 온체인 Tx 해시/원장 기록 연결

> 데모/시험용이라면 **RedeemVault 이벤트 기반**이 깔끔하고 설명하기 좋습니다(감사/트레이서빌리티).

---

# 거버넌스(투표) 설계

* **토큰**: OpenZeppelin `ERC20Votes` (스냅샷/위임, `Permit` 포함)
* **Governor + Timelock**: 제안 → 투표 → 큐 → 실행
* **데모용 제안 주제**: `EXCHANGE_RATE` 변경(온체인에 **ExchangeRateKeeper** 변수를 두고, Governor가 `setExchangeRate` 실행).

  * 실제 적용은 **API가 이 값을 주기적으로 읽어**(또는 이벤트 구독) 환경변수/캐시를 업데이트하거나, **RedeemVault**에 저장된 값을 참조하도록 하면 온·오프체인 정합성이 맞습니다.

---

# 백엔드(NestJS) 설계

## 모듈

* `AuthModule`(간단 토큰/JWT)
* `UsersModule`(유저/지갑 관리)
* `PointsModule`(포인트 잔액/원장)
* `ExchangeModule`(교환 API, 비율 적용, 온체인 호출)
* `TokenModule`(web3.js로 토큰, Governor, Timelock, Vault 래핑)
* `GovernanceModule`(제안/투표/쿼럼 조회)
* `ChainListenerModule`(RedeemVault 등 이벤트 리스너)
* `TxLogModule`(온체인 트랜잭션 로그, 리트라이/상태 추적)

## 주요 책임

* **모든 온체인 트랜잭션은 서버 키로 실행**(과제 요구사항 충족: Dapp 요소를 API 서버에서 web3.js로 처리)
* **idempotencyKey**로 교환 요청 중복 안전성 확보
* **트랜잭션 로그/원장**으로 회계적 추적성 보장

---

# DB 스키마(예시)

* `users(id, email, password_hash, created_at, ...)`
* `wallets(id, user_id, address, private_key_enc(NULL 가능), created_at, ...)`
* `point_balances(user_id, balance, updated_at)`
* `point_ledger(id, user_id, delta, reason ENUM('grant','redeem','exchange_p2t','exchange_t2p',...), ref_id, tx_hash, created_at)`
* `exchange_orders(id, user_id, direction ENUM('P2T','T2P'), points_amount, token_amount, rate, status ENUM('PENDING','ONCHAIN_SENT','DONE','FAILED'), onchain_tx_hash, created_at)`
* `onchain_txs(tx_hash, type, status ENUM('PENDING','CONFIRMED','FAILED'), block_number, payload_json, created_at)`
* `governance_cache(key, value, updated_at)`  // 예: 최신 exchangeRate 캐시

---

# API 설계(요약)

* **유저/지갑**

  * `POST /users` – 회원 생성(로컬 데모는 Ganache 계정 바인딩 or 서버가 지갑 생성)
  * `GET /wallet` – 현재 유저 지갑 주소/잔액 조회(토큰, 포인트)

* **포인트**

  * `GET /points/balance`
  * `POST /points/grant` (관리자 전용, 시드/리허설 용)

* **교환**

  * `POST /exchange/points-to-token` `{ points }`

    * 응답: `{ tokenMinted, txHash, newPointBalance, newTokenBalance }`
  * `POST /exchange/token-to-points` `{ tokens }`

    * (Vault 방식이면 내부에서 approve+deposit)
    * 응답: `{ pointsCredited, onchainTxHash, ... }` (이벤트 반영 후 최종 업데이트)

* **거버넌스**

  * `GET /governance/params` – 현재 투표기간/쿼럼/교환비율(온체인) 등
  * `POST /governance/proposals` – 제안 생성(예: `setExchangeRate(newRate)`)
  * `POST /governance/:id/votes` – 찬성/반대/기권
  * `GET /governance/:id` – 상태/득표수/실행가능 여부

---

# 컨트랙트 구성(/contract)

* `contracts/GovernanceToken.sol`

  * `ERC20`, `ERC20Permit`, `ERC20Votes`, `AccessControl`
  * `MINTER_ROLE`는 API 서버 운영자 키/Timelock에 부여
* `contracts/MyGovernor.sol`

  * `Governor`, `GovernorVotes`, `GovernorCountingSimple`, `TimelockController` 조합
* `contracts/RedeemVault.sol`(옵션)

  * `deposit(uint256 amount)` → 토큰 전송받고 `Deposited(user, amount, points)` 이벤트 발생
  * (선택) `exchangeRate`를 온체인 보관, Governor가 변경 권한
* **테스트**: Hardhat로 기본 단위/시나리오 테스트(민팅, 투표, 비율 변경, 이벤트 등)

---

# 프런트엔드(React) 구성

* 페이지: **Dashboard**(잔액/비율/최근원장), **Exchange**(양방향 교환), **Governance**(제안 목록/상세/투표)
* 모든 온체인 액션은 **API 호출**로 처리(메타마스크 불필요)
* 개발 편의: `.env`로 API baseURL, 표기 네트워크명

---

# Docker Compose 개요(러프)

* `db`: postgres:15, 볼륨 `pgdata`, 포트 5432
* `ganache`: trufflesuite/ganache, 포트 8545, 시드 mnemonic 고정
* `contracts`: node:20-alpine, 작업 디렉토리 `/app/contract`, hardhat 스크립트로 배포 → 배포 아티팩트/주소를 공유 볼륨에 기록
* `api`: node:20-alpine, NestJS. ENV로 DB/체인 RPC/배포주소/운영자 프키 주입. `depends_on: [db, ganache, contracts]`
* `frontend`: node:20-alpine (build) + nginx (serve) 또는 CRA/Vite dev 서버
* (옵션) `adminer`/`pgadmin` UI

> 컨테이너 간 공유를 위해 **공용 네트워크**와 \*\*공유 볼륨(artifacts)\*\*를 두어, contracts가 쓴 `addresses.json`을 api가 읽도록.

---

# 환경변수(예)

* 공통: `NODE_ENV`, `EXCHANGE_RATE=100`
* API:

  * `DATABASE_URL=postgres://...`
  * `CHAIN_RPC=http://ganache:8545`
  * `OPERATOR_PRIVATE_KEY=0x...`
  * `TOKEN_ADDRESS=0x...`, `GOVERNOR_ADDRESS=0x...`, `VAULT_ADDRESS=0x...`
  * `JWT_SECRET=...`
* Contracts: `CHAIN_RPC`, `DEPLOYER_PRIVATE_KEY` (로컬은 ganache 1번 계정)
* Frontend: `VITE_API_BASE_URL=http://localhost:3000`

---

# 테스트 전략

* **Contracts (Hardhat)**:

  * 민팅/번, ERC20Permit, Votes 체크
  * Governor 파이프라인(제안→투표→큐→실행)
  * RedeemVault 이벤트 및 exchangeRate 변경 반영
* **API (Nest Jest)**:

  * 포인트 원장/잔액 비즈니스 로직 단위 테스트
  * 교환 엔드포인트 통합 테스트(가짜/로컬 Ganache)
  * idempotency & 롤백(온체인 실패 → DB 롤백)
* **E2E (docker-compose up)**:

  * 시드 사용자/포인트 생성 → P2T → T2P → 거버넌스 제안/투표로 비율 변경 → P2T 재검증

---

# 보안·운영 고려(과제 범위에서 현실적으로)

* **프라이빗 키 보관**: 과제/로컬 용도이므로 ENV 사용(실전은 HSM/키 매니저 권장)
* **Idempotency-Key**: 교환 API에 헤더로 받아 중복 실행 방지
* **역분개 가능성**: 온체인 실패/성공에 따라 DB 트랜잭션 경계 명확히
* **감사 로그**: 모든 포인트 이동은 원장 + 온체인 Tx 해시 연결
* **권한 분리**: `MINTER_ROLE`은 Timelock 또는 전용 Operator 지갑만

---

# 제안 & 대안

1. **Ganache → Hardhat Node** 대체 제안

   * 최신 EVM/체인 시뮬 특성 반영이 좋아 개발 편의성 ↑(포크 모드, 내장 Ethers 등).
   * 하지만 요청하신 대로 Ganache 유지 가능. 선택 사항.

2. **토큰→포인트는 이벤트 방식 권장**

   * 온체인 입금 → 오프체인 적립으로 “감사 가능” 설계가 명확.
   * 데모에서 설명 포인트도 큼.

3. **프론트 지갑/메타마스크 생략 유지**

   * 요구사항대로 DApp 처리는 서버에서 web3.js 수행.
   * (선택) Governance 화면만 메타마스크 모드 스위치를 제공해 “두 방식 비교 데모”도 가능.

---

# 디렉터리 구조(예시)

```
/ (repo root)
├─ docker-compose.yml
├─ /contract
│  ├─ contracts/*.sol
│  ├─ scripts/deploy.ts
│  ├─ hardhat.config.ts
│  └─ artifacts/addresses.json (배포 후 생성, volume 공유)
├─ /api
│  ├─ src/modules/{users,points,exchange,token,governance,listener,txlog}/...
│  ├─ src/main.ts
│  ├─ ormconfig.ts (or TypeORM config)
│  └─ test/*
├─ /web
│  ├─ src/pages/{Dashboard,Exchange,Governance}.tsx
│  └─ src/lib/api.ts
└─ /ops
   └─ seed.sql / makefile / scripts/*
```

---

필요하면 다음 단계로 **docker-compose 스켈레톤**과 **컨트랙트/API 인터페이스 최소 스텁**(배포 스크립트, Nest 엔드포인트 시그니처, DB 마이그레이션 초안)까지 바로 뽑아드릴게요. 지금 설계에서 수정하고 싶은 부분(예: 토큰→포인트 흐름을 단순 번 방식으로만, 거버넌스 범위를 축소 등) 있으면 말씀만 주세요!

---
---
---
---
---
# 피드백
질문 : 위 구조대로면 개개인 유저가 privatekey를 가지는게 아니고 관리용 pk하나가 있고 얘가 tx를 하는거야? 근데 유저들도 각각 지갑 할당해줘야 하지 않나 전산상
---
---
---
---
---
짚은 포인트가 딱 맞아요.

요약하면, 내가 제안한 구조는 **서버가 트랜잭션을 보내는 운영자 키(Operator PK)** 를 하나 두되, **유저별 온체인 주소는 전산상 반드시 가지고** 가는 **“수탁형(custodial) per-user 지갑”** 모델을 전제로 했습니다. 즉:

# 권장 모델 (과제 최적)

* **운영자 키(1개)**: 민팅/번, 권한 관리, 리레이(가스 지불) 전용.
* **유저 키(각자 1개)**: 서버가 생성·암호화 보관(AES-GCM + KMS/ENV). 유저 주소는 온체인에 실재.
* **가스는 전부 서버가 부담(리레이)**:

  * 토큰 이동: `ERC20Permit` + `transferFrom`(서버가 전송)
  * 투표: OpenZeppelin Governor의 `castVoteBySig`(유저키로 서명 → 서버가 제출)
* **장점**:

  * 유저 주소 단위로 **토큰 보유/스냅샷/투표권**이 온체인에 정확히 귀속.
  * 유저 주소에 **ETH 충전 불필요**(모든 TX는 서버가 내는 형태/메타TX).
  * 요구사항(거버넌스 토큰+투표) 충족하면서 시연 간단.

## 흐름 정리

* **가입 시**: 서버가 유저용 EOA 생성 → `address`, `pk_enc` 저장(DB `wallets`).
* **포인트→토큰**: 운영자 키로 `mint(userAddress, amount)` → 포인트 차감(DB).
* **토큰→포인트**(두 방식 중 택1):

  * (권장) `permit` → 서버가 `transferFrom(user→Vault)` 또는 `Vault.deposit()` 호출 → Vault 이벤트 수신 후 포인트 적립(DB).
  * (간단) `permit` → 서버가 `burnFrom(user)` → 포인트 적립(DB).
* **거버넌스**: 유저키로 EIP-712 서명(`castVoteBySig`), 서버가 TX 제출. (초기 민팅 때 `delegate(user→user)` 자동 호출 추천)

## DB 필드(추가)

* `wallets(user_id, address, pk_enc, salt, kdf='argon2id', created_at)`
* `governance_cache(exchange_rate, ...)` (온체인 값 캐싱)
* `onchain_txs(...)` (리레이/승인 추적)

# 대안 모델들 (왜 덜 추천?)

* **단일 지갑(옴니버스) + 오프체인 장부**: 투표권이 주소별로 안 나뉘어 **온체인 거버넌스 요건 충족이 애매**.
* **완전 비수탁(메타마스크)**: 요구에서 “API서버가 web3.js로 처리”라 했으니 과제 취지와 다소 상충.

# 보안 메모

* `pk_enc`는 **AES-256-GCM**, 키는 KMS/ENV로 분리, 복호화는 서명 순간에만.
* `idempotency-key`로 교환 API 중복 방지, 온체인 실패 시 DB 롤백.
* 운영자 키와 유저 키 **권한/용도 분리**.

정리: **운영자 PK + 유저별 지갑(서버 수탁) + 메타TX 리레이**가 과제 요구를 깔끔히 만족합니다. 이대로 스캐폴딩 만들 때 `ERC20Permit + ERC20Votes + Governor(castVoteBySig)`만 꼭 켜두면, 유저 주소에 ETH가 없어도 모든 기능 데모 가능합니다.

---
---
---
---
---
# 프롬프트 정리 요청

위 구조로 개발한다는 전재에서, 난 cursor를 이용해 개발할거야. cursor로 빈 프로젝트에서 처음부터 개발하기 좋게 프롬프트를 정리해줘. 전체 개발을 한번에 요청하는게 아니라, 적당한 컨택스트분량이 되도록 쪼개는걸 고려해줘
---
---
---
---
---
# 프롬프트 정리

목적: 빈 리포지토리에서 docker-compose 기반 모노레포(Dapp) 전체 구성을 Cursor로 단계별 생성. 각 단계는 맥락 부담을 줄이기 위해 1~2개 컴포넌트만 다룹니다.

규칙: 각 프롬프트는 Cursor에 그대로 붙여넣어 사용하세요. 매 단계 후 git add . && git commit -m "stepX" 권장.

공통 변수(모든 단계 상단에 붙여 사용 권장)

프로젝트명: asset-exchange-dapp

포트: API 3000, Web 5173, Ganache 8545, Postgres 5432, Adminer 8080

기본 교환비율: EXCHANGE_RATE=100 (1 토큰 = 100 포인트)

체인: 로컬은 Ganache. Dev/Prod는 CHAIN_RPC로 주입만.

0단계. 리포지토리 초기화 프롬프트

프롬프트

당신은 코드 생성 도우미입니다. 빈 리포지토리에서 다음을 생성하세요.
1) 모노레포 구조
/
├─ package.json (workspaces: ["contract","api","web"])
├─ .editorconfig (2-space indent, utf-8)
├─ .gitignore (node_modules, dist, .env, artifacts, coverage 등)
├─ README.md (프로젝트 개요/실행 개요 섹션만 스텁)
├─ docker-compose.yml (빈 스텁: services 키만)
├─ /contract (빈)
├─ /api (빈)
├─ /web (빈)
└─ /ops (빈)

2) 루트 package.json에 공통 스크립트:
- "bootstrap": 각 워크스페이스 설치
- "format": prettier 실행(나중에 설치)

3) 루트 README.md에는 “구성요소”, “실행 순서(요약)” 제목만 작성.

요구사항: 실제 파일 생성. 불필요한 설명문 제외. 생성/수정한 파일 경로와 내용만 응답.

1단계. Docker Compose 스캐폴드

프롬프트

다음 서비스를 갖는 docker-compose.yml을 채워주세요.
services:
- db: postgres:15, env POSTGRES_USER=app, POSTGRES_PASSWORD=app, POSTGRES_DB=app, volume pgdata, port 5432
- adminer: adminer, depends_on db, port 8080
- ganache: trufflesuite/ganache:latest, port 8545, cmd: --wallet.mnemonic "test test test test test test test test test test test junk" --chain.chainId 1337
- contracts: node:20-alpine, 작업디렉토리 /app/contract, volumes: repo 마운트, command: sh -c "npm ci && npx hardhat run scripts/deploy.ts --network local"
- api: node:20-alpine, 작업디렉토리 /app/api, env: DATABASE_URL, CHAIN_RPC=http://ganache:8545, EXCHANGE_RATE=100, OPERATOR_PRIVATE_KEY=0xabc..., TOKEN_ADDRESS, GOVERNOR_ADDRESS, VAULT_ADDRESS(초기엔 비움), depends_on: [db, ganache, contracts], ports: 3000:3000
- web: node:20-alpine, 작업디렉토리 /app/web, depends_on: [api], ports: 5173:5173

네트워크 1개와 볼륨 pgdata 포함. 처음엔 contracts 결과물 주소가 없으므로, 이 단계에서는 placeholder로 빈 값 허용.
README의 "실행 순서(요약)" 섹션에 docker-compose up 안내 3~4줄 추가.
파일 변경분만 출력.

2단계. Contracts: Hardhat 기본 세팅

프롬프트

/contract 워크스페이스에 Hardhat(TypeScript) 프로젝트를 초기화하고 다음을 생성:
- package.json (hardhat, typescript, ts-node, @openzeppelin/contracts 설치 스크립트)
- hardhat.config.ts: 네트워크 "local"(url: http://ganache:8545, chainId 1337)
- contracts/
  - GovernanceToken.sol (ERC20, ERC20Permit, ERC20Votes, AccessControl; name "GovToken", symbol "GOV")
  - MyGovernor.sol (OZ Governor + TimelockController 조합; 투표기간/지연 기본값 간단히)
  - RedeemVault.sol (토큰 deposit 받고 Deposited(user, amount, points) 이벤트 발생; exchangeRate는 저장)
- scripts/deploy.ts:
  1) GovToken 배포 → MINTER_ROLE을 deployer에 부여
  2) Timelock+Governor 배포 및 연결
  3) RedeemVault 배포(초기 exchangeRate=100, token 주소 세팅)
  4) project 루트 공유 경로(../contract/artifacts/addresses.json)에 주소 저장
- tsconfig.json

요구사항: 컴파일/배포가 로컬 Ganache에서 동작하도록. 생성/수정 파일 내용만 출력.

3단계. Contracts: 기본 테스트

프롬프트

Hardhat 테스트를 /contract/test에 추가:
- token.spec.ts: mint, permit, votes 체크(스냅샷/위임 기본)
- governor.spec.ts: 제안→투표→큐→실행 happy path 최소 시나리오
- vault.spec.ts: deposit 이벤트 발생 및 exchangeRate 조회 테스트
npm scripts에 "test" 추가. 변경 파일만 출력.

4단계. API: NestJS 부트스트랩 + TypeORM 연결

프롬프트

/api 워크스페이스에 NestJS(Typescript) 프로젝트 생성. 설정:
- 패키지: @nestjs/*, typeorm, pg, web3, dotenv, class-validator
- src/modules: users, wallets, points, exchange, token, governance, listener, txlog (빈 모듈)
- src/config: env.config.ts (dotenv 로딩), ormconfig.ts (TypeORM DataSource)
- src/main.ts: validationPipe, prefix /api
- entities 기본 스켈레톤: User, Wallet, PointBalance, PointLedger, ExchangeOrder, OnchainTx
- .env.example: DATABASE_URL, CHAIN_RPC, EXCHANGE_RATE, OPERATOR_PRIVATE_KEY 등
- package.json 스크립트: start:dev, migration:generate, migration:run

파일 변경분만 출력.

5단계. API: TokenModule(web3.js 래퍼)

프롬프트

TokenModule을 구현하세요.
- src/modules/token/token.module.ts
- src/modules/token/token.service.ts: web3 인스턴스 생성(provider=CHAIN_RPC), addresses.json 로딩, GovToken/Timelock/Governor/Vault ABI 최소 래퍼(메서드 서명만), operator 계정 구성(OPERATOR_PRIVATE_KEY)
- src/modules/token/abi/*.json (필요 최소 ABI; Hardhat artifacts에서 발췌한 최소치로 스텁 가능)
- src/modules/token/token.controller.ts: 헬스체크용 GET /api/token/addresses → 배포주소 반환

변경 파일만 출력.

6단계. API: PointsModule (오프체인 포인트 관리)

프롬프트

PointsModule을 구현.
- 엔드포인트:
  - GET /api/points/balance → 현재 유저(임시: X-User-Id 헤더)의 포인트 잔액
  - POST /api/points/grant {amount} (관리자용) → 원장 기록
- 서비스: 트랜잭션 처리, PointLedger에 reason('grant') 기록
- 마이그레이션/엔터티 구체화: PointBalance(balance numeric), PointLedger(delta, reason, refId, txHash, createdAt)
간단한 e2e 테스트 1개 포함.
변경 파일만 출력.

7단계. API: ExchangeModule (포인트→토큰)

프롬프트

ExchangeModule에 P2T 흐름 구현.
- POST /api/exchange/points-to-token {points}
동작:
1) DB 트랜잭션으로 포인트 차감 및 ledger 기록(reason='exchange_p2t')
2) TokenService로 GovToken.mint(userAddress, tokenAmount) 실행
3) OnchainTx 로그와 ledger에 txHash 연결
4) 응답: { tokenMinted, txHash, newPointBalance }

X-User-Id로 user 조회 → wallets.address 사용. 단위 환산: tokenAmount = points / EXCHANGE_RATE.
에러 시 DB 롤백.

변경 파일만 출력.

8단계. API: ExchangeModule (토큰→포인트, Vault 이벤트 방식)

프롬프트

T2P 흐름을 RedeemVault 이벤트 방식으로 구현.
- POST /api/exchange/token-to-points {tokens}
동작:
1) 서버가 operator로 user 토큰 이동(permit 없으면 approve 대행 스텁) 후 Vault.deposit(tokens)
2) 즉시 응답은 onchainTxHash
3) ListenerModule이 Vault의 Deposited(user, amount, points) 이벤트를 구독하여 포인트 적립(reason='exchange_t2p')
4) 적립 후 ExchangeOrder 상태를 DONE으로 업데이트

listener:
- src/modules/listener/listener.service.ts: web3 subscribe 또는 폴링으로 이벤트 수신

변경 파일만 출력.

9단계. API: GovernanceModule (제안/투표 by sig)

프롬프트

GovernanceModule 구현.
- GET /api/governance/params → exchangeRate(온체인), 투표기간, 지연 등
- POST /api/governance/proposals {newRate} → Governor에 setExchangeRate(newRate) 제안 생성(txHash 반환)
- POST /api/governance/:id/votes {support} → castVoteBySig 또는 서버 전송 대행(데모 스텁)
- 제안 상태 조회 GET /api/governance/:id

TokenService에 필요한 governor 메서드 추가.
변경 파일만 출력.

10단계. Frontend(Vite React TS) 스캐폴드

프롬프트

/web에 Vite React TS 앱 생성.
- 페이지: Dashboard(잔액/최근원장 간단표), Exchange(양방향 폼), Governance(제안 생성/투표)
- src/lib/api.ts: fetch 래퍼(baseURL=VITE_API_BASE_URL)
- .env.example: VITE_API_BASE_URL=http://localhost:3000
- 각 페이지는 API 호출만(온체인 직접 접근 없음)
- 최소 UI만 (폼, 테이블)

변경 파일만 출력.

11단계. Seed & Runbook

프롬프트

/ops 디렉터리에 초기 실행 스크립트 추가.
- seed.sql: 기본 유저/지갑(ganache 1번 주소)과 포인트 10_000 적립
- makefile 또는 node 스크립트: 1) contracts 배포 확인 2) api 마이그레이션 3) seed 적용 4) 헬스체크
- README 실행 가이드 보강: docker-compose up, 주소 파일 경로, Adminer 접속 정보, 시연 시나리오(P2T→T2P→거버넌스→재교환)

변경 파일만 출력.

12단계. 테스트 묶음 & CI(옵션)

프롬프트

- /contract: npm test 통과 확인용 워크플로 또는 스크립트
- /api: jest unit/e2e 최소 3개, "npm run test" 스크립트
- 루트 README에 "테스트 방법" 섹션 추가

변경 파일만 출력.

빠른 체크리스트



팁

Cursor에 각 단계 프롬프트를 그대로 붙여넣기하고, 생성된 파일만 출력하도록 지시해 맥락 낭비를 줄이세요.

장문 출력 방지: "변경 파일만 출력"을 항상 포함.

하드한 부분(permit/signature, governor 파이프라인)은 먼저 스텁으로 두고 이후 단계에서 확장.

---
---
---
---
---

# step013 까지 수행후 실제 실행 가능하도록 정리

---
---
---
---
---

# 프론트 이쁘게 만들도록 bolt.new 사용, 관련해 프롬프트 요청

front부분이 예쁘지 않아서 bolt.new 에서 프론트를 만들고선 /web 경로에 옮기려고해. bolt에 쓰게 프롬프트좀 해줘 --- api서버에서 만든 기능들 OLD_READMEl.md 참고해서 테스트 가능해야 함. 일단은 주소는 localhost로 호출하게 하고. 해당 프롬프트 루트에 front_prompt.md에 작성

---
---
---
---
---

