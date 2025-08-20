// Points API Types
export interface PointsBalance {
  userId: string;
  balance: string;
}

export interface GrantPointsRequest {
  amount: string;
}

// Token API Types
export interface TokenAddresses {
  GovernanceToken?: string;
  RedeemVault?: string;
  MyGovernor?: string;
  TimelockController?: string;
}

export interface TokenBalance {
  userId: string;
  address?: string;
  tokenBalance: string;
}

// Exchange API Types
export interface PointsToTokenRequest {
  points: string;
}

export interface PointsToTokenResponse {
  tokenMinted: string;
  txHash: string;
  newPointBalance: string;
}

export interface TokenToPointsRequest {
  tokens: string;
}

export interface TokenToPointsResponse {
  onchainTxHash: string;
}

// Governance API Types
export interface GovernanceParams {
  exchangeRate: string;
  votingDelay: string;
  votingPeriod: string;
}

export interface CreateProposalRequest {
  newRate: string;
}

export interface CreateProposalResponse {
  txHash: string;
}

export interface VoteRequest {
  support: number; // 0=Against, 1=For, 2=Abstain
}

export interface VoteResponse {
  txHash: string;
}

export interface ProposalState {
  id: string;
  state: number;
}