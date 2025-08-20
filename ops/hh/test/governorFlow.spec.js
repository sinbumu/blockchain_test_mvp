const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('Governor Flow', function () {
  it('propose → vote → queue → execute updates vault exchangeRate', async function () {
    const [deployer] = await ethers.getSigners();

    const GovToken = await ethers.getContractFactory('GovernanceToken');
    const govToken = await GovToken.deploy();
    await govToken.waitForDeployment();
    const MINTER_ROLE = await govToken.MINTER_ROLE();
    await (await govToken.grantRole(MINTER_ROLE, deployer.address)).wait();

    const Timelock = await ethers.getContractFactory('TimelockController');
    const timelock = await Timelock.deploy(1, [], [], deployer.address);
    await timelock.waitForDeployment();

    const Governor = await ethers.getContractFactory('MyGovernor');
    const governor = await Governor.deploy(await govToken.getAddress(), await timelock.getAddress());
    await governor.waitForDeployment();

    const PROPOSER_ROLE = await timelock.PROPOSER_ROLE();
    const EXECUTOR_ROLE = await timelock.EXECUTOR_ROLE();
    const ADMIN_ROLE = await timelock.TIMELOCK_ADMIN_ROLE();
    await (await timelock.grantRole(PROPOSER_ROLE, await governor.getAddress())).wait();
    await (await timelock.grantRole(EXECUTOR_ROLE, ethers.ZeroAddress)).wait();
    await (await timelock.revokeRole(ADMIN_ROLE, deployer.address)).wait();

    const Vault = await ethers.getContractFactory('RedeemVault');
    const vault = await Vault.deploy(await govToken.getAddress(), 100);
    await vault.waitForDeployment();
    await (await vault.transferOwnership(await timelock.getAddress())).wait();

    // voting power
    await (await govToken.mint(deployer.address, 100n)).wait();
    await (await govToken.delegate(deployer.address)).wait();

    const iface = new ethers.Interface(['function setExchangeRate(uint256 newRate)']);
    const calldata = iface.encodeFunctionData('setExchangeRate', [200]);

    // propose
    const tx = await governor.propose([await vault.getAddress()], [0], [calldata], 'Set exchange rate to 200');
    const receipt = await tx.wait();
    const evt = receipt.logs.find(l => l.fragment && l.fragment.name === 'ProposalCreated');
    const proposalId = evt.args.proposalId;

    // move to Active and vote
    await ethers.provider.send('evm_mine');
    await (await governor.castVote(proposalId, 1)).wait();

    // wait end
    for (let i = 0; i < 12; i++) await ethers.provider.send('evm_mine');

    // queue
    const descHash = ethers.id('Set exchange rate to 200');
    await (await governor.queue([await vault.getAddress()], [0], [calldata], descHash)).wait();

    // advance time past timelock delay (1s) and mine
    await ethers.provider.send('evm_increaseTime', [2]);
    await ethers.provider.send('evm_mine');

    // execute
    await (await governor.execute([await vault.getAddress()], [0], [calldata], descHash)).wait();

    expect(await vault.exchangeRate()).to.equal(200n);
  });
});


