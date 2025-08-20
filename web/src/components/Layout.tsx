import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Settings } from 'lucide-react';
import { getUserId, setUserId } from '../lib/api';
import { useQueryClient } from '@tanstack/react-query';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUserIdModalOpen, setIsUserIdModalOpen] = useState(false);
  const location = useLocation();
  const queryClient = useQueryClient();

  const invalidateBalances = () => {
    queryClient.invalidateQueries({ queryKey: ['points', 'balance'] });
    queryClient.invalidateQueries({ queryKey: ['token', 'balance'] });
  };

  const navigation = [
    { name: 'Dashboard', path: '/' },
    { name: 'Exchange', path: '/exchange' },
    { name: 'Governance', path: '/governance' },
    { name: 'About', path: '/about' },
  ];

  // demo 고정 사용자
  React.useEffect(() => {
    setUserId('demo@example.com');
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex-shrink-0">
              <Link to="/" onClick={invalidateBalances} className="text-2xl font-bold text-blue-600">
                DeFi Gov
              </Link>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex space-x-8">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={item.path === '/' ? invalidateBalances : undefined}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    location.pathname === item.path
                      ? 'text-blue-600 bg-blue-50'
                      : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
                  }`}
                >
                  {item.name}
                </Link>
              ))}
            </nav>

            {/* User ID and Mobile menu button */}
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setIsUserIdModalOpen(true)}
                className="hidden sm:flex items-center space-x-2 px-3 py-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
              >
                <Settings className="w-4 h-4" />
                <span>{getUserId()}</span>
              </button>
              
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="md:hidden p-2 rounded-md text-gray-600 hover:text-blue-600 hover:bg-blue-50"
              >
                {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Navigation */}
          {isMenuOpen && (
            <div className="md:hidden py-4 border-t border-gray-200">
              <div className="space-y-2">
                {navigation.map((item) => (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setIsMenuOpen(false)}
                    onMouseDown={item.path === '/' ? invalidateBalances : undefined}
                    className={`block px-3 py-2 rounded-md text-base font-medium transition-colors ${
                      location.pathname === item.path
                        ? 'text-blue-600 bg-blue-50'
                        : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
                    }`}
                  >
                    {item.name}
                  </Link>
                ))}
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    setIsUserIdModalOpen(true);
                  }}
                  className="flex items-center space-x-2 w-full px-3 py-2 text-base font-medium text-gray-600 hover:text-blue-600 transition-colors"
                >
                  <Settings className="w-4 h-4" />
                  <span>User ID: {getUserId()}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* User ID Modal */}
      {isUserIdModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-2">Current User</h3>
            <div className="space-y-2 text-sm text-gray-700">
              <div><span className="text-gray-500">Email:</span> demo@example.com</div>
              <div><span className="text-gray-500">UUID:</span> 11111111-1111-1111-1111-111111111111</div>
            </div>
            <div className="flex justify-end mt-4">
              <button onClick={() => setIsUserIdModalOpen(false)} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;