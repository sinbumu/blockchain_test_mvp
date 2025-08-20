import { DataSource, DataSourceOptions } from 'typeorm';
import { env } from './env.config';
import { User } from '../entities/user.entity';
import { Wallet } from '../entities/wallet.entity';
import { PointBalance } from '../entities/point-balance.entity';
import { PointLedger } from '../entities/point-ledger.entity';
import { ExchangeOrder } from '../entities/exchange-order.entity';
import { OnchainTx } from '../entities/onchain-tx.entity';
import { GovernanceProposal } from '../entities/governance-proposal.entity';

export const ormconfig: DataSourceOptions = {
  type: 'postgres',
  url: env.DATABASE_URL,
  entities: [User, Wallet, PointBalance, PointLedger, ExchangeOrder, OnchainTx, GovernanceProposal],
  synchronize: true,
  logging: false,
};

export const AppDataSource = new DataSource(ormconfig);
export default ormconfig;


