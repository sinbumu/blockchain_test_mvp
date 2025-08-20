import { Module } from '@nestjs/common';
import { EnvModule } from '../config/env.config';
import { TypeOrmModule } from '@nestjs/typeorm';
import ormconfig from '../config/ormconfig';
import { TokenModule } from './token/token.module';
import { PointsModule } from './points/points.module';
import { ExchangeModule } from './exchange/exchange.module';
import { ListenerModule } from './listener';
import { GovernanceModule } from './governance/governance.module';

@Module({
  imports: [EnvModule, TypeOrmModule.forRoot(ormconfig), TokenModule, PointsModule, ExchangeModule, ListenerModule, GovernanceModule],
})
export class AppModule {}


