import React, { useState } from 'react';
import { RefreshCw, Coins, Database } from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '../components/Card';
import Button from '../components/Button';
import Field from '../components/Field';
import LoadingSpinner from '../components/LoadingSpinner';
import { usePointsBalance, useTokenAddresses, useGrantPoints, useTokenBalance } from '../hooks/useApi';

const Dashboard: React.FC = () => {
  const [grantAmount, setGrantAmount] = useState('');
  
  const { data: balance, isLoading: balanceLoading, refetch: refetchBalance } = usePointsBalance();
  const { refetch: refetchTokenBalance } = useTokenBalance();
  const { data: addresses, isLoading: addressesLoading, refetch: refetchAddresses } = useTokenAddresses();
  const grantMutation = useGrantPoints();

  const handleGrantPoints = async () => {
    if (!grantAmount || isNaN(Number(grantAmount))) {
      toast.error('Please enter a valid amount');
      return;
    }

    try {
      const result = await grantMutation.mutateAsync({ amount: grantAmount });
      toast.success(`Successfully granted ${grantAmount} points`);
      setGrantAmount('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to grant points');
    }
  };

  const handleRefresh = () => {
    refetchBalance();
    refetchAddresses();
    refetchTokenBalance();
    toast.success('Data refreshed');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <Button
          onClick={handleRefresh}
          variant="secondary"
          className="gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Points Balance Card */}
        <Card title="Points Balance" className="lg:col-span-1">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-blue-100 rounded-full">
              <Coins className="w-8 h-8 text-blue-600" />
            </div>
            <div>
              {balanceLoading ? (
                <LoadingSpinner size="sm" />
              ) : (
                <>
                  <div className="text-3xl font-bold text-gray-900">
                    {balance?.balance || '0'}
                  </div>
                  <div className="text-sm text-gray-600">
                    User: {balance?.userId || 'N/A'}
                  </div>
                </>
              )}
            </div>
          </div>
        </Card>

        {/* Token Balance Card */}
        <TokenBalanceCard />

        {/* Grant Points Card */}
        <Card title="Grant Points" className="lg:col-span-1">
          <div className="space-y-4">
            <Field
              label="Amount"
              type="number"
              value={grantAmount}
              onChange={setGrantAmount}
              placeholder="Enter amount to grant"
              disabled={grantMutation.isPending}
            />
            <Button
              onClick={handleGrantPoints}
              loading={grantMutation.isPending}
              disabled={!grantAmount}
              className="w-full"
            >
              Grant Points
            </Button>
          </div>
        </Card>
      </div>

      {/* Deployed Addresses Card */}
      <Card title="Deployed Addresses" className="mt-6">
        <div className="flex items-center space-x-2 mb-4">
          <Database className="w-5 h-5 text-gray-600" />
          <span className="text-sm text-gray-600">Smart Contract Addresses</span>
        </div>
        
        {addressesLoading ? (
          <LoadingSpinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contract
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Address
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {addresses ? Object.entries(addresses).map(([key, value]) => (
                  <tr key={key} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {key}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-mono">
                      {value || 'Not deployed'}
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={2} className="px-6 py-4 text-center text-sm text-gray-500">
                      No addresses available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Dashboard;

const TokenBalanceCard: React.FC = () => {
  const { data, isLoading } = useTokenBalance();
  return (
    <Card title="Token Balance" className="lg:col-span-1">
      <div className="flex items-center space-x-4">
        <div className="p-3 bg-green-100 rounded-full">
          <Coins className="w-8 h-8 text-green-600" />
        </div>
        <div>
          {isLoading ? (
            <LoadingSpinner size="sm" />
          ) : (
            <>
              <div className="text-3xl font-bold text-gray-900">
                {data?.tokenBalance || '0'}
              </div>
              <div className="text-sm text-gray-600">
                Wallet: {data?.address || 'N/A'}
              </div>
            </>
          )}
        </div>
      </div>
    </Card>
  );
};