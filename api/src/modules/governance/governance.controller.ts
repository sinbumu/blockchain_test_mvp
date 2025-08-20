import { Body, Controller, Get, Param, Post, Query, BadRequestException } from '@nestjs/common';
import { TokenService } from '../token/token.service';
import { IsIn, IsString, Matches } from 'class-validator';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GovernanceProposal } from '../../entities/governance-proposal.entity';

class ProposalDto {
  @IsString()
  @Matches(/^\d+$/)
  newRate!: string;
}
class VoteDto {
  @IsIn([0, 1, 2])
  support!: number;
}

@Controller('governance')
export class GovernanceController {
  constructor(
    private readonly token: TokenService,
    @InjectRepository(GovernanceProposal) private readonly proposals: Repository<GovernanceProposal>,
  ) {}

  @Get('params')
  async params() {
    return this.token.getGovernanceParams();
  }

  @Post('proposals')
  async propose(@Body() body: ProposalDto) {
    // 1) reject if same as current
    const params = await this.token.getGovernanceParams();
    if (String(params.exchangeRate) === String(body.newRate)) {
      throw new BadRequestException('same as current exchange rate');
    }

    // 2) reject if an equivalent proposal is already pending/queued
    const calldata = (this.token.vault().methods as any).setExchangeRate(body.newRate).encodeABI();
    const existing = await this.proposals
      .createQueryBuilder('p')
      .where('p.calldatasJson = :cd', { cd: JSON.stringify([calldata]) })
      .andWhere("p.status <> 'executed'")
      .getOne();
    if (existing) {
      throw new BadRequestException('similar proposal already exists');
    }

    const res: any = await this.token.proposeSetExchangeRate(body.newRate);
    // read ProposalCreated event to get proposalId if not returned
    const gov = this.token.governor();
    let proposalId = res.proposalId as string | undefined;
    if (!proposalId) {
      const receipt = await this.token.web3.eth.getTransactionReceipt((res as any).txHash);
      const eventSig = this.token.web3.utils.sha3('ProposalCreated(uint256,address,address[],uint256[],string[],bytes[],uint256,uint256,string)');
      const log = receipt.logs.find((l: any) => l.topics && l.topics[0] === eventSig);
      if (log) {
        const decoded = (gov as any)._decodeEventABI.call({ name: 'ProposalCreated' }, log);
        proposalId = String(decoded.returnValues.proposalId);
      }
    }
    const desc = res.description || `Set exchange rate to ${body.newRate}`;
    const descHash = res.descriptionHash || this.token.web3.utils.keccak256(desc);
    const record = this.proposals.create({
      proposalId: String(proposalId || ''),
      description: desc,
      descriptionHash: descHash,
      targetsJson: JSON.stringify([this.token.vault().options.address]),
      valuesJson: JSON.stringify([0]),
      calldatasJson: JSON.stringify([(this.token.vault().methods as any).setExchangeRate(body.newRate).encodeABI()]),
      txHash: (res as any).txHash,
      status: 'proposed',
    });
    await this.proposals.save(record);
    return { txHash: (res as any).txHash, proposalId: record.proposalId };
  }

  @Post(':id/votes')
  async vote(@Param('id') id: string, @Body() body: VoteDto, @Query('await') awaitFlag?: string) {
    const state = await this.token.getProposalState(id);
    if (state !== 1) {
      throw new BadRequestException(`proposal not Active. current state=${state}`);
    }
    const txHash = await this.token.castVote(id, body.support);
    if (awaitFlag) {
      const targetStates = new Set([3, 4]); // Defeated or Succeeded
      let tries = 20;
      while (tries-- > 0) {
        const st = await this.token.getProposalState(id);
        if (targetStates.has(st)) break;
      }
    }
    return { txHash };
  }

  @Get(':id')
  async state(@Param('id') id: string) {
    const state = await this.token.getProposalState(id);
    return { id, state };
  }

  @Post(':id/queue')
  async queue(@Param('id') id: string, @Query('await') awaitFlag?: string) {
    let rec = await this.proposals.findOne({ where: { proposalId: id } });
    // recover or fix metadata from events
    const ev = await this.token.getProposalFromEvents(id);
    if (!rec && !ev) return { error: 'not found' };
    if (ev && (!rec || rec.descriptionHash !== ev.descriptionHash)) {
      if (!rec) {
        rec = this.proposals.create({ proposalId: id } as any) as unknown as GovernanceProposal;
      }
      rec.description = rec.description || 'Recovered from events';
      rec.descriptionHash = ev.descriptionHash;
      rec.targetsJson = JSON.stringify(ev.targets);
      rec.valuesJson = JSON.stringify(ev.values);
      rec.calldatasJson = JSON.stringify(ev.calldatas);
      rec.status = rec.status || 'proposed';
      await this.proposals.save(rec);
    }
    if (!rec) {
      throw new BadRequestException('proposal not found');
    }
    const state = await this.token.getProposalState(id);
    if (state !== 4) {
      throw new BadRequestException(`proposal not Succeeded. current state=${state}`);
    }
    const txHash = await this.token.queueProposal(rec);
    rec.status = 'queued';
    rec.txHash = txHash;
    await this.proposals.save(rec);
    if (awaitFlag) {
      let tries = 20;
      while (tries-- > 0) {
        const st = await this.token.getProposalState(id);
        if (st === 5) break; // Queued
      }
    }
    return { txHash };
  }

  @Post(':id/execute')
  async execute(@Param('id') id: string, @Query('await') awaitFlag?: string) {
    let rec = await this.proposals.findOne({ where: { proposalId: id } });
    const ev = await this.token.getProposalFromEvents(id);
    if (!rec && !ev) return { error: 'not found' };
    if (ev && (!rec || rec.descriptionHash !== ev.descriptionHash)) {
      if (!rec) {
        rec = this.proposals.create({ proposalId: id } as any) as unknown as GovernanceProposal;
      }
      rec.description = rec.description || 'Recovered from events';
      rec.descriptionHash = ev.descriptionHash;
      rec.targetsJson = JSON.stringify(ev.targets);
      rec.valuesJson = JSON.stringify(ev.values);
      rec.calldatasJson = JSON.stringify(ev.calldatas);
      rec.status = rec.status || 'queued';
      await this.proposals.save(rec);
    }
    if (!rec) {
      throw new BadRequestException('proposal not found');
    }
    const state = await this.token.getProposalState(id);
    if (state !== 5) {
      throw new BadRequestException(`proposal not Queued. current state=${state}`);
    }
    const txHash = await this.token.executeProposal(rec);
    rec.status = 'executed';
    rec.txHash = txHash;
    await this.proposals.save(rec);
    if (awaitFlag) {
      let tries = 20;
      while (tries-- > 0) {
        const st = await this.token.getProposalState(id);
        if (st === 7) break; // Executed
      }
    }
    return { txHash };
  }

  @Post('delegate')
  async delegate() {
    const txHash = await this.token.delegateToSelf();
    return { txHash };
  }

  @Post('mine')
  async mine(@Query('blocks') blocks = '2') {
    const mined = await this.token.mineBlocks(parseInt(blocks || '2', 10));
    return { mined };
  }
}


