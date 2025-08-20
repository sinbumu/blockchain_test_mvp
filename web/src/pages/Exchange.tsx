import React, { useState } from 'react';
import { ArrowRightLeft, TrendingUp, TrendingDown, Settings } from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '../components/Card';
import Button from '../components/Button';
import Field from '../components/Field';
import JsonDisplay from '../components/JsonDisplay';
import { usePointsToToken, useTokenToPoints, useGovernanceParams } from '../hooks/useApi';

const Exchange: React.FC = () => {
  const [pointsAmount, setPointsAmount] = useState('');
  const [tokensAmount, setTokensAmount] = useState('');
  const [lastResult, setLastResult] = useState<any>(null);

  const pointsToTokenMutation = usePointsToToken();
  const tokenToPointsMutation = useTokenToPoints();
  const { data: params, isLoading: paramsLoading, refetch: refetchParams } = useGovernanceParams();

  const handlePointsToToken = async () => {
    if (!pointsAmount || isNaN(Number(pointsAmount))) {
      toast.error('Please enter a valid points amount');
      return;
    }

    try {
      const result = await pointsToTokenMutation.mutateAsync({ points: pointsAmount });
      setLastResult({ type: 'Points → Token', data: result });
      toast.success(`Successfully converted ${pointsAmount} points to tokens`);
      setPointsAmount('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to convert points to token');
    }
  };

  const handleTokenToPoints = async () => {
    if (!tokensAmount || isNaN(Number(tokensAmount))) {
      toast.error('Please enter a valid tokens amount');
      return;
    }

    try {
      const result = await tokenToPointsMutation.mutateAsync({ tokens: tokensAmount });
      setLastResult({ type: 'Token → Points', data: result });
      toast.success(`Successfully converted ${tokensAmount} tokens to points`);
      setTokensAmount('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to convert token to points');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3">
        <ArrowRightLeft className="w-8 h-8 text-blue-600" />
        <h1 className="text-3xl font-bold text-gray-900">Exchange</h1>
      </div>

      {/* Current Parameters inline */}
      <Card title="Current Parameters">
        <div className="flex items-center space-x-2 mb-4">
          <Settings className="w-5 h-5 text-gray-600" />
          <span className="text-sm text-gray-600">System Configuration</span>
          <div className="flex-1" />
          <Button variant="secondary" onClick={() => refetchParams()} className="!py-1 !px-3">Refresh</Button>
        </div>
        {paramsLoading ? (
          <div className="py-2 text-sm text-gray-500">Loading...</div>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Points to Token */}
        <Card title="Points → Token">
          <div className="space-y-4">
            <div className="flex items-center space-x-2 mb-3">
              <TrendingUp className="w-5 h-5 text-green-600" />
              <span className="text-sm text-gray-600">Convert points to governance tokens</span>
            </div>
            
            <Field
              label="Points Amount"
              type="number"
              value={pointsAmount}
              onChange={setPointsAmount}
              placeholder="Enter points to convert"
              disabled={pointsToTokenMutation.isPending}
            />
            
            <Button
              onClick={handlePointsToToken}
              loading={pointsToTokenMutation.isPending}
              disabled={!pointsAmount}
              className="w-full"
            >
              Convert to Token
            </Button>
          </div>
        </Card>

        {/* Token to Points */}
        <Card title="Token → Points">
          <div className="space-y-4">
            <div className="flex items-center space-x-2 mb-3">
              <TrendingDown className="w-5 h-5 text-orange-600" />
              <span className="text-sm text-gray-600">Convert governance tokens to points</span>
            </div>
            
            <Field
              label="Tokens Amount"
              type="number"
              value={tokensAmount}
              onChange={setTokensAmount}
              placeholder="Enter tokens to convert"
              disabled={tokenToPointsMutation.isPending}
            />
            
            <Button
              onClick={handleTokenToPoints}
              loading={tokenToPointsMutation.isPending}
              disabled={!tokensAmount}
              className="w-full"
            >
              Convert to Points
            </Button>
          </div>
        </Card>
      </div>

      {/* Last Result */}
      {lastResult && (
        <Card title="Last Exchange Result">
          <JsonDisplay 
            data={lastResult.data} 
            title={lastResult.type}
          />
        </Card>
      )}
    </div>
  );
};

export default Exchange;