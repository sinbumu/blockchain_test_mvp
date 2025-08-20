import { Module } from '@nestjs/common';
import * as dotenv from 'dotenv';

dotenv.config();

@Module({})
export class EnvModule {}

export const env = {
  DATABASE_URL: process.env.DATABASE_URL || 'postgres://app:app@db:5432/app',
  CHAIN_RPC: process.env.CHAIN_RPC || 'http://ganache:8545',
  EXCHANGE_RATE: parseInt(process.env.EXCHANGE_RATE || '100', 10),
  OPERATOR_PRIVATE_KEY: process.env.OPERATOR_PRIVATE_KEY || '0xabc...',
};


