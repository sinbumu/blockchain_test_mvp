const { ethers } = require('hardhat');
const fs = require('fs');
const path = require('path');

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log('Deployer:', deployer.address);

  const GovToken = await ethers.getContractFactory('GovernanceToken');
  const gov = await GovToken.deploy();
  await gov.waitForDeployment();
  const govAddr = await gov.getAddress();
  console.log('GovernanceToken:', govAddr);

  const MINTER_ROLE = await gov.MINTER_ROLE();
  await (await gov.grantRole(MINTER_ROLE, deployer.address)).wait();

  const Timelock = await ethers.getContractFactory('TimelockController');
  const timelock = await Timelock.deploy(1, [], [], deployer.address);
  await timelock.waitForDeployment();
  const tlAddr = await timelock.getAddress();
  console.log('TimelockController:', tlAddr);

  const Governor = await ethers.getContractFactory('MyGovernor');
  const governor = await Governor.deploy(govAddr, tlAddr);
  await governor.waitForDeployment();
  const govnAddr = await governor.getAddress();
  console.log('MyGovernor:', govnAddr);

  const PROPOSER_ROLE = await timelock.PROPOSER_ROLE();
  const EXECUTOR_ROLE = await timelock.EXECUTOR_ROLE();
  const ADMIN_ROLE = await timelock.TIMELOCK_ADMIN_ROLE();
  await (await timelock.grantRole(PROPOSER_ROLE, govnAddr)).wait();
  await (await timelock.grantRole(EXECUTOR_ROLE, ethers.ZeroAddress)).wait();
  await (await timelock.revokeRole(ADMIN_ROLE, deployer.address)).wait();

  const Vault = await ethers.getContractFactory('RedeemVault');
  const vault = await Vault.deploy(govAddr, 100);
  await vault.waitForDeployment();
  const vaultAddr = await vault.getAddress();
  console.log('RedeemVault:', vaultAddr);
  await (await vault.transferOwnership(tlAddr)).wait();

  const outPath = path.resolve(__dirname, '../../../contract/artifacts/addresses.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify({
    network: 'local',
    chainId: 1337,
    GovernanceToken: govAddr,
    RedeemVault: vaultAddr,
    MyGovernor: govnAddr,
    TimelockController: tlAddr
  }, null, 2));
  console.log('Addresses written:', outPath);
}

main().catch((e) => { console.error(e); process.exit(1); });


