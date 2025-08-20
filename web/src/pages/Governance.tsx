import React, { useState } from 'react';
import { Vote, Settings, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '../components/Card';
import Button from '../components/Button';
import Field from '../components/Field';
import LoadingSpinner from '../components/LoadingSpinner';
import JsonDisplay from '../components/JsonDisplay';
import { api } from '../lib/api';
import { 
  useGovernanceParams, 
  useCreateProposal, 
  useVote, 
  useProposalState,
  useQueueProposal,
  useExecuteProposal,
  useDelegate,
  useMine,
} from '../hooks/useApi';

const Governance: React.FC = () => {
  const [newRate, setNewRate] = useState('');
  const [proposalId, setProposalId] = useState('');
  const [support, setSupport] = useState('1'); // 1=For by default
  const [stateProposalId, setStateProposalId] = useState('');
  const [lastResult, setLastResult] = useState<any>(null);

  const { data: params, isLoading: paramsLoading, refetch: refetchParams } = useGovernanceParams();
  const createProposalMutation = useCreateProposal();
  const voteMutation = useVote();
  const queueMutation = useQueueProposal();
  const executeMutation = useExecuteProposal();
  const delegateMutation = useDelegate();
  const mineMutation = useMine();
  const { data: proposalState, isLoading: stateLoading, refetch: refetchState } = useProposalState(stateProposalId);

  const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));

  const handleCreateProposal = async () => {
    if (!newRate || isNaN(Number(newRate))) {
      toast.error('Please enter a valid exchange rate');
      return;
    }

    const t = toast.loading('Create Proposal: delegating...');
    try {
      await delegateMutation.mutateAsync();
      toast.loading('Create Proposal: mining 2 blocks...', { id: t });
      await mineMutation.mutateAsync({ blocks: 2 });
      await sleep(1000);
      toast.loading('Create Proposal: proposing...', { id: t });
      const result = await createProposalMutation.mutateAsync({ newRate });
      setLastResult({ type: 'Proposal Created', data: result });
      if ((result as any)?.proposalId) setProposalId((result as any).proposalId);
      toast.success('Proposal created successfully', { id: t });
      setNewRate('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create proposal', { id: t });
    }
  };

  const getState = async (id: string) => {
    const res = await api<{ id: string; state: number }>(`/api/governance/${id}`);
    return res.state;
  };

  const waitForState = async (id: string, target: number, tries = 10) => {
    for (let i = 0; i < tries; i++) {
      await mineMutation.mutateAsync({ blocks: 2 });
      await sleep(1000);
      const s = await getState(id);
      if (s === target) return s;
    }
    return await getState(id);
  };

  const handleVote = async () => {
    if (!proposalId) {
      toast.error('Please enter a proposal ID');
      return;
    }

    const t = toast.loading('Vote: preparing blocks...');
    try {
      await mineMutation.mutateAsync({ blocks: 2 });
      await sleep(1000);
      toast.loading('Vote: submitting...', { id: t });
      const result = await voteMutation.mutateAsync({ 
        id: proposalId, 
        support: parseInt(support) 
      });
      setLastResult({ type: 'Vote Submitted', data: result });
      toast.success('Vote submitted', { id: t });
      await waitForState(proposalId, 4, 15);
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit vote', { id: t });
    }
  };

  const handleCheckState = () => {
    if (!stateProposalId) {
      toast.error('Please enter a proposal ID');
      return;
    }
    refetchState();
  };

  const getSupportText = (support: string) => {
    switch (support) {
      case '0': return 'Against';
      case '1': return 'For';
      case '2': return 'Abstain';
      default: return 'Unknown';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3">
        <Vote className="w-8 h-8 text-blue-600" />
        <h1 className="text-3xl font-bold text-gray-900">Governance</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Current Parameters */}
        <Card title="Current Parameters" className="lg:col-span-2">
          <div className="flex items-center space-x-2 mb-4">
            <Settings className="w-5 h-5 text-gray-600" />
            <span className="text-sm text-gray-600">System Configuration</span>
            <div className="flex-1" />
            <Button variant="secondary" onClick={() => refetchParams()} className="!py-1 !px-3">Refresh</Button>
          </div>
          
          {paramsLoading ? (
            <LoadingSpinner />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-sm text-gray-600">Exchange Rate</div>
                <div className="text-xl font-semibold">{params?.exchangeRate || 'N/A'}</div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-sm text-gray-600">Voting Delay</div>
                <div className="text-xl font-semibold">{params?.votingDelay || 'N/A'}</div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-sm text-gray-600">Voting Period</div>
                <div className="text-xl font-semibold">{params?.votingPeriod || 'N/A'}</div>
              </div>
            </div>
          )}
        </Card>

        {/* Create Proposal */}
        <Card title="Create Proposal">
          <div className="space-y-4">
            <div className="flex items-center space-x-2 mb-3">
              <FileText className="w-5 h-5 text-blue-600" />
              <span className="text-sm text-gray-600">Propose new exchange rate</span>
            </div>
            
            <Field
              label="New Exchange Rate"
              type="number"
              value={newRate}
              onChange={setNewRate}
              placeholder="Enter new rate"
              disabled={createProposalMutation.isPending}
            />
            
            <Button
              onClick={handleCreateProposal}
              loading={createProposalMutation.isPending}
              disabled={!newRate}
              className="w-full"
            >
              Create Proposal
            </Button>
          </div>
        </Card>

        {/* Vote on Proposal */}
        <Card title="Vote on Proposal">
          <div className="space-y-4">
            <Field
              label="Proposal ID"
              value={proposalId}
              onChange={setProposalId}
              placeholder="Enter proposal ID"
              disabled={voteMutation.isPending}
            />
            
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Vote Decision
              </label>
              <select
                value={support}
                onChange={(e) => setSupport(e.target.value)}
                disabled={voteMutation.isPending}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="0">Against</option>
                <option value="1">For</option>
                <option value="2">Abstain</option>
              </select>
            </div>
            
            <Button
              onClick={handleVote}
              loading={voteMutation.isPending}
              disabled={!proposalId}
              className="w-full"
            >
              Submit Vote ({getSupportText(support)})
            </Button>
          </div>
        </Card>
      </div>

      {/* Proposal State Check */}
      <Card title="Check Proposal State">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-4">
            <Field
              label="Proposal ID"
              value={stateProposalId}
              onChange={setStateProposalId}
              placeholder="Enter proposal ID to check"
            />
            <Button
              onClick={handleCheckState}
              disabled={!stateProposalId}
              className="w-full"
            >
              Check State
            </Button>
          </div>
          
          <div className="space-y-2">
            {stateLoading ? (
              <LoadingSpinner />
            ) : proposalState ? (
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-sm text-gray-600">Proposal State</div>
                <div className="text-xl font-semibold">State: {proposalState.state}</div>
                <div className="text-sm text-gray-600 mt-1">ID: {proposalState.id}</div>
              </div>
            ) : (
              <div className="text-sm text-gray-500">Enter a proposal ID and click "Check State"</div>
            )}
          </div>
        </div>
      </Card>

      {/* Queue & Execute */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Queue Proposal">
          <div className="space-y-4">
            <Field
              label="Proposal ID"
              value={proposalId}
              onChange={setProposalId}
              placeholder="Enter proposal ID"
              disabled={queueMutation.isPending}
            />
            <Button
              onClick={async () => {
                if (!proposalId) return toast.error('Enter proposal ID');
                const t = toast.loading('Queue: preparing...');
                try {
                  await mineMutation.mutateAsync({ blocks: 2 });
                  await sleep(1000);
                  // ensure Succeeded state (4) before queue
                  await waitForState(proposalId, 4, 15);
                  toast.loading('Queue: submitting...', { id: t });
                  const res = await queueMutation.mutateAsync({ id: proposalId });
                  setLastResult({ type: 'Queued', data: res });
                  toast.success('Proposal queued', { id: t });
                } catch (e: any) {
                  toast.error((e as any).message || 'Queue failed', { id: t });
                }
              }}
              loading={queueMutation.isPending}
              disabled={!proposalId}
              className="w-full"
            >
              Queue
            </Button>
          </div>
        </Card>

        <Card title="Execute Proposal">
          <div className="space-y-4">
            <Field
              label="Proposal ID"
              value={proposalId}
              onChange={setProposalId}
              placeholder="Enter proposal ID"
              disabled={executeMutation.isPending}
            />
            <Button
              onClick={async () => {
                if (!proposalId) return toast.error('Enter proposal ID');
                const t = toast.loading('Execute: preparing...');
                try {
                  await mineMutation.mutateAsync({ blocks: 2 });
                  await sleep(1000);
                  // ensure Queued state (5) before execute
                  await waitForState(proposalId, 5, 15);
                  toast.loading('Execute: submitting...', { id: t });
                  const res = await executeMutation.mutateAsync({ id: proposalId });
                  setLastResult({ type: 'Executed', data: res });
                  toast.success('Proposal executed', { id: t });
                  // refresh params after successful execute
                  await refetchParams();
                } catch (e: any) {
                  toast.error((e as any).message || 'Execute failed', { id: t });
                }
              }}
              loading={executeMutation.isPending}
              disabled={!proposalId}
              className="w-full"
            >
              Execute
            </Button>
          </div>
        </Card>
      </div>

      {/* Last Result */}
      {lastResult && (
        <Card title="Last Action Result">
          <JsonDisplay 
            data={lastResult.data} 
            title={lastResult.type}
          />
        </Card>
      )}
    </div>
  );
};

export default Governance;