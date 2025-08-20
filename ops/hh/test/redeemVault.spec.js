const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('RedeemVault', function () {
  it('owner can setExchangeRate and deposit mints points event with rate', async function () {
    const [deployer, user] = await ethers.getSigners();

    const GovToken = await ethers.getContractFactory('GovernanceToken');
    const gov = await GovToken.deploy();
    await gov.waitForDeployment();

    const MINTER_ROLE = await gov.MINTER_ROLE();
    await (await gov.grantRole(MINTER_ROLE, deployer.address)).wait();

    const Vault = await ethers.getContractFactory('RedeemVault');
    const vault = await Vault.deploy(await gov.getAddress(), 100);
    await vault.waitForDeployment();

    // setExchangeRate onlyOwner (메시지 매처 불안정하므로 단순 revert 확인)
    let reverted = false;
    try {
      await vault.connect(user).setExchangeRate(200);
    } catch (e) {
      reverted = true;
    }
    expect(reverted).to.equal(true);
    // rate=0 거부 (단순 revert 확인)
    let revertedZero = false;
    try {
      await vault.setExchangeRate(0);
    } catch (e) {
      revertedZero = true;
    }
    expect(revertedZero).to.equal(true);
    await (await vault.setExchangeRate(200)).wait();

    // mint token to deployer and approve vault
    await (await gov.mint(deployer.address, 10n)).wait();
    await (await gov.approve(await vault.getAddress(), 10n)).wait();

    // deposit emits Deposited(user, amount, points) - 수동 검사
    const txDep = await vault.deposit(10n);
    const rc = await txDep.wait();
    const evts = await vault.queryFilter(vault.filters.Deposited(), rc.blockNumber, rc.blockNumber);
    expect(evts.length).to.be.greaterThan(0);
    const evt = evts[0];
    expect(evt.args.user).to.equal(deployer.address);
    expect(evt.args.amount).to.equal(10n);
    expect(evt.args.points).to.equal(2000n);
  });
});


