import { Module } from '@nestjs/common';
import { GovernanceController } from './governance.controller';
import { TokenModule } from '../token/token.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GovernanceProposal } from '../../entities/governance-proposal.entity';

@Module({
  imports: [TokenModule, TypeOrmModule.forFeature([GovernanceProposal])],
  controllers: [GovernanceController],
})
export class GovernanceModule {}


