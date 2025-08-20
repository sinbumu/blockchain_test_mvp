import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExchangeService } from './exchange.service';
import { ExchangeController } from './exchange.controller';
import { User } from '../../entities/user.entity';
import { Wallet } from '../../entities/wallet.entity';
import { PointBalance } from '../../entities/point-balance.entity';
import { PointLedger } from '../../entities/point-ledger.entity';
import { OnchainTx } from '../../entities/onchain-tx.entity';
import { ExchangeOrder } from '../../entities/exchange-order.entity';
import { TokenModule } from '../token/token.module';
import { PointsModule } from '../points/points.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Wallet, PointBalance, PointLedger, OnchainTx, ExchangeOrder]),
    TokenModule,
    PointsModule,
  ],
  providers: [ExchangeService],
  controllers: [ExchangeController],
})
export class ExchangeModule {}


