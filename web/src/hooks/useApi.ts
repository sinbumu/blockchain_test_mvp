import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type {
  PointsBalance,
  GrantPointsRequest,
  TokenAddresses,
  TokenBalance,
  PointsToTokenRequest,
  PointsToTokenResponse,
  TokenToPointsRequest,
  TokenToPointsResponse,
  GovernanceParams,
  CreateProposalRequest,
  CreateProposalResponse,
  VoteRequest,
  VoteResponse,
  ProposalState,
} from '../types/api';

// Points hooks
export const usePointsBalance = () => {
  return useQuery<PointsBalance>({
    queryKey: ['points', 'balance'],
    queryFn: () => api<PointsBalance>('/api/points/balance'),
  });
};

export const useGrantPoints = () => {
  const queryClient = useQueryClient();
  
  return useMutation<PointsBalance, Error, GrantPointsRequest>({
    mutationFn: (data) => api<PointsBalance>('/api/points/grant', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['points', 'balance'] });
    },
  });
};

// Token hooks
export const useTokenAddresses = () => {
  return useQuery<TokenAddresses>({
    queryKey: ['token', 'addresses'],
    queryFn: () => api<TokenAddresses>('/api/token/addresses'),
  });
};

export const useTokenBalance = () => {
  return useQuery<TokenBalance>({
    queryKey: ['token', 'balance'],
    queryFn: () => api<TokenBalance>('/api/token/balance'),
  });
};

// Exchange hooks
export const usePointsToToken = () => {
  const queryClient = useQueryClient();
  
  return useMutation<PointsToTokenResponse, Error, PointsToTokenRequest>({
    mutationFn: (data) => api<PointsToTokenResponse>('/api/exchange/points-to-token', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['points', 'balance'] });
    },
  });
};

export const useTokenToPoints = () => {
  return useMutation<TokenToPointsResponse, Error, TokenToPointsRequest>({
    mutationFn: (data) => api<TokenToPointsResponse>('/api/exchange/token-to-points', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  });
};

// Governance hooks
export const useGovernanceParams = () => {
  return useQuery<GovernanceParams>({
    queryKey: ['governance', 'params'],
    queryFn: () => api<GovernanceParams>('/api/governance/params'),
  });
};

export const useCreateProposal = () => {
  return useMutation<CreateProposalResponse, Error, CreateProposalRequest>({
    mutationFn: (data) => api<CreateProposalResponse>('/api/governance/proposals', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  });
};

export const useVote = () => {
  return useMutation<VoteResponse, Error, { id: string } & VoteRequest>({
    mutationFn: ({ id, ...data }) => api<VoteResponse>(`/api/governance/${id}/votes`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  });
};

export const useProposalState = (id: string) => {
  return useQuery<ProposalState>({
    queryKey: ['governance', 'proposal', id],
    queryFn: () => api<ProposalState>(`/api/governance/${id}`),
    enabled: !!id,
  });
};

// Governance queue/execute/delegate hooks
export const useQueueProposal = () => {
  return useMutation<{ txHash: string }, Error, { id: string }>({
    mutationFn: ({ id }) => api<{ txHash: string }>(`/api/governance/${id}/queue?await=1`, { method: 'POST' }),
  });
};

export const useExecuteProposal = () => {
  return useMutation<{ txHash: string }, Error, { id: string }>({
    mutationFn: ({ id }) => api<{ txHash: string }>(`/api/governance/${id}/execute?await=1`, { method: 'POST' }),
  });
};

export const useDelegate = () => {
  return useMutation<{ txHash: string }, Error, void>({
    mutationFn: () => api<{ txHash: string }>(`/api/governance/delegate`, { method: 'POST' }),
  });
};

export const useMine = () => {
  return useMutation<{ mined: number }, Error, { blocks?: number }>({
    mutationFn: ({ blocks = 2 } = {}) =>
      api<{ mined: number }>(`/api/governance/mine?blocks=${blocks}`, { method: 'POST' }),
  });
};