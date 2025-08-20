# API 명세서 (Base path: /api)

모든 엔드포인트는 Content-Type: application/json을 사용합니다. 일부 엔드포인트는 x-user-id 헤더를 요구합니다. 값은 이메일 또는 임의 문자열(자동 이메일 치환) 가능.

## 공통
- BigInt 값은 문자열로 직렬화되어 반환됩니다.
- 에러는 { statusCode, message, error } 형태로 반환됩니다.

---

## Token

### GET /api/token/addresses
- 설명: 배포된 컨트랙트 주소 반환
- 응답 예시:
{"GovernanceToken":"0x...","TimelockController":"0x...","MyGovernor":"0x...","RedeemVault":"0x..."}

### GET /api/token/balance
- 헤더: x-user-id: <string>
- 설명: 현재 사용자 지갑 주소 기준 토큰 잔액 조회
- 응답 예시:
{"userId":"<uuid>","address":"0x...","tokenBalance":"100"}

---

## Points

### GET /api/points/balance
- 헤더: x-user-id
- 설명: 포인트 잔액 조회(없으면 0으로 초기화)
- 응답: { userId, balance }

### POST /api/points/grant
- 헤더: x-user-id
- 바디: { "amount": "1000" }
- 설명: 포인트 부여, 원장 기록 생성
- 응답: { userId, balance }

---

## Exchange

### POST /api/exchange/points-to-token
- 헤더: x-user-id
- 바디: { "points": "<uint>" }
- 설명: 온체인 Vault 환율을 사용해 포인트를 토큰으로 교환. 사용 포인트는 내림 적용(잔여는 유지)
- 성공 응답: { "tokenMinted": "10", "txHash": "0x...", "newPointBalance": "900" }
- 오류: 400 points required | points must be > 0 | points below 1 token | insufficient points

### POST /api/exchange/token-to-points
- 헤더: x-user-id
- 바디: { "tokens": "<uint>" }
- 설명: 운영자 지갑이 Vault에 예치하여 포인트 적립. 예상 포인트는 환율*토큰 수로 계산, 실제 적립은 리스너가 Deposited 이벤트를 처리 후 반영
- 성공 응답: { "onchainTxHash": "0x...", "expectedPoints": "1000" }

---

## Governance

### GET /api/governance/params
- 설명: { exchangeRate, votingDelay, votingPeriod } 반환

### POST /api/governance/proposals
- 바디: { "newRate": "<uint>" }
- 설명: 환율 변경 제안 생성. 동일 환율 또는 유사 제안 존재 시 거부
- 응답: { txHash, proposalId }

### POST /api/governance/:id/votes
- 바디: { "support": 0|1|2 } (Against|For|Abstain)
- 쿼리: ?await=1 선택 시 Defeated(3) 또는 Succeeded(4)까지 폴링
- 설명: Active(1) 상태에서만 투표 가능
- 응답: { txHash }

### GET /api/governance/:id
- 설명: 현재 상태 조회 { id, state } (OpenZeppelin Governor 상태 값)

### POST /api/governance/:id/queue
- 쿼리: ?await=1 선택 시 Queued(5)까지 폴링
- 설명: Succeeded(4) 상태에서만 큐잉, 메타데이터 불일치 시 이벤트로 복구 후 진행
- 응답: { txHash }

### POST /api/governance/:id/execute
- 쿼리: ?await=1 선택 시 Executed(7)까지 폴링
- 설명: Queued(5) 상태에서만 실행, 메타데이터 불일치 시 이벤트로 복구 후 진행
- 응답: { txHash }

### POST /api/governance/delegate
- 설명: 운영자 지갑을 자기위임
- 응답: { txHash }

### POST /api/governance/mine?blocks=2
- 설명: 로컬 체인에서 블록 채굴(테스트/데모 편의)
- 응답: { mined: <number> }

---

## 참고
- 모든 엔드포인트는 글로벌 prefix /api 가 붙습니다.
- CORS: http://localhost:5173, http://127.0.0.1:5173 허용.
- JSON의 BigInt는 문자열로 직렬화되어 반환됩니다.
- 컨트랙트 주소는 contract/artifacts/addresses.json에서 자동 로딩됩니다.
