다음 요구사항으로 프론트엔드(React + Vite + TS)를 생성해 주세요. 결과물은 `web/` 경로로 옮겨 사용할 예정이므로, 프로젝트 루트는 임시여도 무방합니다. API는 모두 `http://localhost:3000` 을 호출하며, 요청 헤더에 `X-User-Id: demo@example.com`를 반드시 포함하세요.

## 기술 스택
- React 18 + Vite + TypeScript
- 상태/데이터: React Query 또는 SWR (간단 캐시/로딩/에러 처리)
- UI: Tailwind CSS 또는 깔끔한 CSS(컴포넌트화, 반응형 메뉴 포함). 미니멀하고 현대적인 스타일

## 공통
- 환경변수 사용: `VITE_API_BASE_URL`(기본값 `http://localhost:3000`)
- 통신 래퍼: `src/lib/api.ts`
  - 기본 헤더 `{ 'Content-Type': 'application/json', 'X-User-Id': 'demo-user' }`
  - `api<T>(path: string, init?: RequestInit): Promise<T>` 구현
- 전역 레이아웃: 간단한 상단 네비게이션(로고/메뉴: Dashboard, Exchange, Governance, About)
- 에러/성공 피드백: 토스트 또는 상단 알림 배너
- 포트: `5173`로 실행, CORS는 서버에서 허용됨

## 페이지 요구사항

### 1) Dashboard
- 목적: 현재 유저의 포인트 잔액과 시스템 주소 정보 확인
- API 호출
  - GET `/api/points/balance` → `{ userId, balance }`
  - GET `/api/token/addresses` → `{ GovernanceToken, RedeemVault, MyGovernor, TimelockController, ... }`
- UI
  - 카드 1: Points Balance (큰 숫자)
  - 카드 2: Deployed Addresses (표 형태)
  - 액션(선택): 관리용 포인트 지급 폼(POST `/api/points/grant` { amount }) — 결과/오류 토스트

### 2) Exchange
- 목적: 포인트↔토큰 교환 트랜잭션 트리거
- API 호출
  - P2T: POST `/api/exchange/points-to-token` { points }
    - 응답: `{ tokenMinted, txHash, newPointBalance }`
  - T2P: POST `/api/exchange/token-to-points` { tokens }
    - 응답: `{ onchainTxHash }`
- UI
  - 좌측 카드: Points → Token
    - 입력: `points`(문자열 숫자)
    - 버튼: Convert → 결과/오류 표시
  - 우측 카드: Token → Points
    - 입력: `tokens`(문자열 숫자)
    - 버튼: Convert → 결과/오류 표시
  - 최근 결과 패널(JSON pretty)

### 3) Governance
- 목적: 교환 비율 등 거버넌스 파라미터 확인/제안/투표
- API 호출
  - GET `/api/governance/params` → `{ exchangeRate, votingDelay, votingPeriod }`
  - POST `/api/governance/proposals` { newRate } → `{ txHash }`
  - POST `/api/governance/:id/votes` { support } → `{ txHash }` (`support`: 0=Against, 1=For, 2=Abstain)
  - GET `/api/governance/:id` → `{ id, state }`
- UI
  - Params 카드: 현재 파라미터 표시
  - Propose 카드: `newRate` 입력 + 제안 버튼 (txHash 표시)
  - Vote/State 카드: `proposalId`, `support` 입력 + 투표/상태조회 버튼
  - 결과 패널(JSON 표시)

### 4) About (선택)
- 시스템 개요, 실행 순서, 테스트 팁(예: 먼저 Dashboard에서 주소 확인 → Exchange에서 P2T 수행 → Governance 제안/투표 → 비율 변경 후 재교환)

## 코드 구조 예시
```
src/
  lib/api.ts
  components/
    Card.tsx, Field.tsx, Button.tsx, Toast.tsx
  pages/
    Dashboard.tsx
    Exchange.tsx
    Governance.tsx
    About.tsx
  main.tsx (라우팅/QueryClient/Tailwind 포함)
```

## API 스펙 상세 (요청은 모두 JSON, 헤더 `X-User-Id` 필수)
- GET `/api/points/balance` → `{ userId: string, balance: string }`
- POST `/api/points/grant` body `{ amount: string }` → `{ userId, balance }`
- GET `/api/token/addresses` → `{ GovernanceToken?: string, RedeemVault?: string, MyGovernor?: string, TimelockController?: string }`
- POST `/api/exchange/points-to-token` body `{ points: string }` → `{ tokenMinted: string, txHash: string, newPointBalance: string }`
- POST `/api/exchange/token-to-points` body `{ tokens: string }` → `{ onchainTxHash: string }`
- GET `/api/governance/params` → `{ exchangeRate: string, votingDelay: string, votingPeriod: string }`
- POST `/api/governance/proposals` body `{ newRate: string }` → `{ txHash: string }`
- POST `/api/governance/:id/votes` body `{ support: number }` → `{ txHash: string }`
- GET `/api/governance/:id` → `{ id: string, state: number }`

## UX 요구
- 로딩 스피너/디세이블 처리
- 실패 시 에러 메시지/토스트
- 숫자 입력은 문자열로 서버에 전달(정수만)
- 헤더 `X-User-Id`는 기본 `demo-user`로 세팅하되, 상단에서 변경 가능하도록 토글/입력(옵션)

## 개발 스크립트
- `npm run dev` → 5173 포트에서 실행
- `.env` 예시: `VITE_API_BASE_URL=http://localhost:3000`

## 완료 기준 (Acceptance)
- Dashboard에서 잔액과 주소 조회 가능
- Exchange에서 P2T/T2P 요청이 성공하고 결과가 화면에 표시됨
- Governance에서 파라미터 조회/제안/투표/상태조회가 동작
- 모든 API 호출에 `X-User-Id` 헤더가 포함되고, 오류 시 사용자에게 가시적인 피드백 제공

