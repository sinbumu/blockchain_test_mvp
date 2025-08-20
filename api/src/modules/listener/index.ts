import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ListenerService } from './listener.service';
import { TokenModule } from '../token/token.module';
import { User } from '../../entities/user.entity';
import { PointBalance } from '../../entities/point-balance.entity';
import { PointLedger } from '../../entities/point-ledger.entity';
import { ExchangeOrder } from '../../entities/exchange-order.entity';
import { OnchainTx } from '../../entities/onchain-tx.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, PointBalance, PointLedger, ExchangeOrder, OnchainTx]), TokenModule],
  providers: [ListenerService],
})
export class ListenerModule {}

