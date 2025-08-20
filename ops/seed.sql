-- Reset tables for idempotent seeding (PostgreSQL)
TRUNCATE TABLE
  governance_proposals,
  onchain_txs,
  exchange_orders,
  point_ledger,
  point_balances,
  wallets,
  users
RESTART IDENTITY CASCADE;

-- User
INSERT INTO users (id, email, "createdAt", "updatedAt")
VALUES ('11111111-1111-1111-1111-111111111111', 'demo@example.com', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- Wallet (Shared operator/deployer for demo)
INSERT INTO wallets (id, "userId", address, "createdAt", "updatedAt")
VALUES (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
  NOW(), NOW()
)
ON CONFLICT (id) DO NOTHING;

-- Point balance 10_000
INSERT INTO point_balances (id, "userId", balance, "createdAt", "updatedAt")
VALUES ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', '10000', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- Ledger entry
INSERT INTO point_ledger (id, "userId", delta, reason, "createdAt")
VALUES ('44444444-4444-4444-4444-444444444444', '11111111-1111-1111-1111-111111111111', '10000', 'grant_seed', NOW())
ON CONFLICT (id) DO NOTHING;

