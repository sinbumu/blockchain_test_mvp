require('@nomicfoundation/hardhat-ethers');
const path = require('path');

module.exports = {
  solidity: {
    version: '0.8.20',
    settings: { optimizer: { enabled: true, runs: 200 } }
  },
  defaultNetwork: 'local',
  networks: {
    local: {
      url: 'http://ganache:8545',
      chainId: 1337,
      // ensure deployer uses the same private key as API OPERATOR_PRIVATE_KEY
      accounts: [process.env.OPERATOR_PRIVATE_KEY || '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80']
    }
  },
  paths: {
    root: __dirname,
    sources: path.resolve(__dirname, './contracts'),
    cache: path.resolve(__dirname, './cache'),
    artifacts: path.resolve(__dirname, './artifacts'),
    tests: path.resolve(__dirname, './test'),
  }
};

