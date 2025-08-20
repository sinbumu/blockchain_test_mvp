import { Injectable } from '@nestjs/common';
import { env } from '../../config/env.config';
import Web3 from 'web3';
import fs from 'fs';
import path from 'path';

type Addresses = {
  GovernanceToken?: string;
  TimelockController?: string;
  MyGovernor?: string;
  RedeemVault?: string;
};

@Injectable()
export class TokenService {
  public readonly web3: Web3;
  public readonly operator: any;
  private readonly addresses: Addresses;
  private readonly govTokenAbi: any[];
  private readonly timelockAbi: any[];
  private readonly governorAbi: any[];
  private readonly vaultAbi: any[];

  constructor() {
    this.web3 = new Web3(new Web3.providers.HttpProvider(env.CHAIN_RPC));
    this.operator = this.web3.eth.accounts.privateKeyToAccount(env.OPERATOR_PRIVATE_KEY);
    this.web3.eth.accounts.wallet.add(this.operator);

    const addressesPath = path.resolve(process.cwd(), '../contract/artifacts/addresses.json');
    this.addresses = fs.existsSync(addressesPath)
      ? JSON.parse(fs.readFileSync(addressesPath, 'utf-8'))
      : {};

    // 최소 ABI 로드
    this.govTokenAbi = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, 'abi/GovernanceToken.min.json'), 'utf-8')
    );
    this.timelockAbi = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, 'abi/TimelockController.min.json'), 'utf-8')
    );
    this.governorAbi = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, 'abi/MyGovernor.min.json'), 'utf-8')
    );
    this.vaultAbi = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, 'abi/RedeemVault.min.json'), 'utf-8')
    );
  }

  getAddresses() {
    return this.addresses;
  }

  govToken() {
    const address = this.addresses.GovernanceToken!;
    return new this.web3.eth.Contract(this.govTokenAbi as any, address);
  }

  timelock() {
    const address = this.addresses.TimelockController!;
    return new this.web3.eth.Contract(this.timelockAbi as any, address);
  }

  governor() {
    const address = this.addresses.MyGovernor!;
    return new this.web3.eth.Contract(this.governorAbi as any, address);
  }

  vault() {
    const address = this.addresses.RedeemVault!;
    return new this.web3.eth.Contract(this.vaultAbi as any, address);
  }

  async getGovernanceParams() {
    const gov = this.governor();
    const votingDelay = await gov.methods.votingDelay().call();
    const votingPeriod = await gov.methods.votingPeriod().call();
    const rate = await this.vault().methods.exchangeRate().call();
    return { exchangeRate: rate, votingDelay, votingPeriod };
  }

  async getTokenBalance(address: string): Promise<string> {
    const gov = this.govToken();
    const bal = await gov.methods.balanceOf(address).call();
    return String(bal);
  }

  async proposeSetExchangeRate(newRate: string) {
    const vault = this.vault();
    const vaultAddr = vault.options.address;
    const calldata = (vault.methods as any).setExchangeRate(newRate).encodeABI();
    const gov = this.governor();
    const from = this.operator.address;

    // ensure proposer has voting power (mint tokens if needed) then delegate and mine a couple blocks
    try {
      const govToken = this.govToken();
      const bal: string = String((await govToken.methods.balanceOf(from).call()) ?? '0');
      if (bal === '0') {
        await govToken.methods.mint(from, '100').send({ from });
      }
      await (govToken.methods as any).delegate(from).send({ from });
      await this.mineBlocks(2);
    } catch {}

    const description = `Set exchange rate to ${newRate} @ ${Date.now()}`;
    const receipt = await gov.methods
      .propose([vaultAddr], [0], [calldata], description)
      .send({ from });
    // derive proposalId like OZ Governor does: hashProposal(...)
    const descHash = this.web3.utils.keccak256(description);
    const proposalId = await (gov.methods as any)
      .hashProposal([vaultAddr], [0], [calldata], descHash)
      .call();
    return { txHash: receipt.transactionHash, proposalId, description, descriptionHash: descHash } as any;
  }

  async castVote(proposalId: string, support: number) {
    const gov = this.governor();
    const from = this.operator.address;
    const tx = await gov.methods.castVote(proposalId, support).send({ from });
    return tx.transactionHash;
  }

  async getProposalState(proposalId: string) {
    const gov = this.governor();
    const state = await gov.methods.state(proposalId).call();
    return Number(state);
  }

  async delegateToSelf() {
    const from = this.operator.address;
    const govToken = this.govToken();
    const tx = await (govToken.methods as any).delegate(from).send({ from });
    return tx.transactionHash;
  }

  async mineBlocks(count: number) {
    // ganache: evm_mine 루프 (web3 v4 provider.request 사용)
    const provider: any = this.web3.currentProvider as any;
    for (let i = 0; i < count; i++) {
      if (typeof provider.request === 'function') {
        await provider.request({ method: 'evm_mine', params: [] });
      } else if (typeof provider.send === 'function') {
        await provider.send({ jsonrpc: '2.0', id: Date.now(), method: 'evm_mine', params: [] });
      }
    }
    return count;
  }

  async queueProposal(rec: { targetsJson: string; valuesJson: string; calldatasJson: string; descriptionHash: string }) {
    const gov = this.governor();
    const from = this.operator.address;
    const targets = JSON.parse(rec.targetsJson);
    const values = JSON.parse(rec.valuesJson);
    const calldatas = JSON.parse(rec.calldatasJson);
    const tx = await (gov.methods as any).queue(targets, values, calldatas, rec.descriptionHash).send({ from });
    return tx.transactionHash;
  }

  async executeProposal(rec: { targetsJson: string; valuesJson: string; calldatasJson: string; descriptionHash: string }) {
    const gov = this.governor();
    const from = this.operator.address;
    const targets = JSON.parse(rec.targetsJson);
    const values = JSON.parse(rec.valuesJson);
    const calldatas = JSON.parse(rec.calldatasJson);
    const tx = await (gov.methods as any).execute(targets, values, calldatas, rec.descriptionHash).send({ from });
    return tx.transactionHash;
  }

  async getProposalFromEvents(proposalId: string): Promise<{ targets: string[]; values: string[]; calldatas: string[]; descriptionHash: string } | null> {
    const gov: any = this.governor();
    const web3 = this.web3;
    const latest = await web3.eth.getBlockNumber();
    const events = await gov.getPastEvents('ProposalCreated', { fromBlock: 0, toBlock: latest });
    const found = events.find((e: any) => String(e.returnValues?.proposalId) === String(proposalId));
    if (!found) return null;
    const rv = found.returnValues as any;
    const desc: string = String(rv.description);
    const descHash = web3.utils.keccak256(desc);
    return {
      targets: rv.targets as string[],
      values: (rv.values as any[]).map((v) => String(v)),
      calldatas: rv.calldatas as string[],
      descriptionHash: descHash,
    };
  }
}


