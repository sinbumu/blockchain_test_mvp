import fs from 'fs';
import path from 'path';
import solc from 'solc';
import Web3 from 'web3';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const web3 = new Web3(process.env.CHAIN_RPC || 'http://localhost:8545');

function compile() {
  const sources = {
    'GovernanceToken.sol': fs.readFileSync(path.join(root, 'contract/contracts/GovernanceToken.sol'), 'utf8'),
    'RedeemVault.sol': fs.readFileSync(path.join(root, 'contract/contracts/RedeemVault.sol'), 'utf8'),
    'MyGovernor.sol': fs.readFileSync(path.join(root, 'contract/contracts/MyGovernor.sol'), 'utf8'),
  };
  const input = {
    language: 'Solidity',
    sources: Object.fromEntries(
      Object.entries(sources).map(([k, content]) => [k, { content }])
    ),
    settings: { outputSelection: { '*': { '*': ['abi', 'evm.bytecode'] } } },
  };
  function findImports(importPath) {
    try {
      if (importPath.startsWith('@openzeppelin/')) {
        const full = path.join(root, 'ops/node_modules', importPath);
        return { contents: fs.readFileSync(full, 'utf8') };
      }
      // 상대 경로 처리
      const rel = path.join(root, 'contract', importPath);
      if (fs.existsSync(rel)) return { contents: fs.readFileSync(rel, 'utf8') };
      return { error: 'File not found: ' + importPath };
    } catch (e) {
      return { error: String(e) };
    }
  }
  const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));
  if (output.errors) {
    const fatal = output.errors.find((e) => e.severity === 'error');
    if (fatal) throw new Error(fatal.formattedMessage);
  }
  const gt = output.contracts['GovernanceToken.sol']['GovernanceToken'];
  const rv = output.contracts['RedeemVault.sol']['RedeemVault'];
  const govc = output.contracts['MyGovernor.sol']?.['MyGovernor'];
  const timelockc = output.contracts['@openzeppelin/contracts/governance/TimelockController.sol']?.['TimelockController'];
  return {
    GovernanceToken: { abi: gt.abi, bytecode: '0x' + gt.evm.bytecode.object },
    RedeemVault: { abi: rv.abi, bytecode: '0x' + rv.evm.bytecode.object },
    MyGovernor: govc ? { abi: govc.abi, bytecode: '0x' + govc.evm.bytecode.object } : null,
    TimelockController: timelockc ? { abi: timelockc.abi, bytecode: '0x' + timelockc.evm.bytecode.object } : null,
  };
}

async function deploy() {
  const { GovernanceToken, RedeemVault, MyGovernor, TimelockController } = compile();
  const [deployer] = await web3.eth.getAccounts();

  const Gov = new web3.eth.Contract(GovernanceToken.abi);
  const gov = await Gov.deploy({ data: GovernanceToken.bytecode }).send({ from: deployer, gas: 7_000_000 });

  let timelockAddr = '';
  let governorAddr = '';
  if (TimelockController && MyGovernor) {
    const TL = new web3.eth.Contract(TimelockController.abi);
    const minDelay = 1;
    const tl = await TL.deploy({ data: TimelockController.bytecode, arguments: [minDelay, [], [], deployer] }).send({ from: deployer, gas: 7_000_000 });
    timelockAddr = tl.options.address;

    const G = new web3.eth.Contract(MyGovernor.abi);
    const g = await G.deploy({ data: MyGovernor.bytecode, arguments: [gov.options.address, timelockAddr] }).send({ from: deployer, gas: 7_000_000 });
    governorAddr = g.options.address;

    const PROPOSER_ROLE = await tl.methods.PROPOSER_ROLE().call();
    const EXECUTOR_ROLE = await tl.methods.EXECUTOR_ROLE().call();
    await tl.methods.grantRole(PROPOSER_ROLE, governorAddr).send({ from: deployer });
    await tl.methods.grantRole(EXECUTOR_ROLE, '0x0000000000000000000000000000000000000000').send({ from: deployer });
  }

  const Vault = new web3.eth.Contract(RedeemVault.abi);
  const vault = await Vault.deploy({ data: RedeemVault.bytecode, arguments: [gov.options.address, 100] }).send({ from: deployer, gas: 7_000_000 });

  if (timelockAddr) {
    await vault.methods.transferOwnership(timelockAddr).send({ from: deployer });
  }

  const out = {
    network: 'local',
    chainId: 1337,
    GovernanceToken: gov.options.address,
    RedeemVault: vault.options.address,
    MyGovernor: governorAddr,
    TimelockController: timelockAddr
  };
  const outPath = path.join(root, 'contract/artifacts/addresses.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2));
  console.log('Addresses written:', outPath, out);
}

deploy().catch((e) => { console.error(e); process.exit(1); });


