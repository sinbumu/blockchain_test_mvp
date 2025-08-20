import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TokenService } from '../token/token.service';
import { PointBalance } from '../../entities/point-balance.entity';
import { PointLedger } from '../../entities/point-ledger.entity';
import { User } from '../../entities/user.entity';
import { ExchangeOrder } from '../../entities/exchange-order.entity';
import { OnchainTx } from '../../entities/onchain-tx.entity';

@Injectable()
export class ListenerService implements OnModuleInit {
  private readonly logger = new Logger(ListenerService.name);
  private lastProcessedBlock = 0;
  constructor(
    private readonly token: TokenService,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(PointBalance) private readonly balances: Repository<PointBalance>,
    @InjectRepository(PointLedger) private readonly ledger: Repository<PointLedger>,
    @InjectRepository(ExchangeOrder) private readonly orders: Repository<ExchangeOrder>,
    @InjectRepository(OnchainTx) private readonly onchain: Repository<OnchainTx>,
  ) {}

  async onModuleInit() {
    // Polling for simplicity (Ganache/web3 WS may not be available in all envs)
    const vault = this.token.vault();
    const web3 = this.token.web3;
    try {
      const latest = await web3.eth.getBlockNumber();
      this.lastProcessedBlock = Number(latest);
    } catch (e) {
      this.logger.error('init lastProcessedBlock failed', e as any);
    }
    setInterval(async () => {
      try {
        const latest = Number(await web3.eth.getBlockNumber());
        const fromBlock = this.lastProcessedBlock + 1;
        if (fromBlock > latest) return;
        const events: any[] = await (vault as any).getPastEvents('Deposited', { fromBlock, toBlock: latest });
        for (const ev of events) {
          const { user, amount, points } = (ev as any).returnValues;
          await this.handleDeposit(String(user), String(amount), String(points), String((ev as any).transactionHash));
        }
        this.lastProcessedBlock = latest;
      } catch (e) {
        this.logger.error(e);
      }
    }, 5000);
  }

  private async handleDeposit(userAddress: string, amount: string, points: string, txHash: string) {
    // find user by wallet
    const user = await this.users
      .createQueryBuilder('u')
      .leftJoinAndSelect('wallets', 'w', 'w.userId = u.id')
      .where('w.address = :addr', { addr: userAddress })
      .getOne();
    if (!user) return;

    await this.balances.manager.transaction(async (tx) => {
      const balRepo = tx.getRepository(PointBalance);
      const ledgerRepo = tx.getRepository(PointLedger);
      const orderRepo = tx.getRepository(ExchangeOrder);
      const onchainRepo = tx.getRepository(OnchainTx);

      // idempotency: skip if this txHash already processed in ledger
      const existing = await ledgerRepo.findOne({ where: { txHash } });
      if (existing) {
        return;
      }

      let bal = await balRepo.findOne({ where: { user: { id: user.id } }, relations: ['user'] });
      if (!bal) bal = balRepo.create({ user, balance: '0' });
      bal.balance = (BigInt(bal.balance) + BigInt(points)).toString();
      await balRepo.save(bal);

      const entry = ledgerRepo.create({ user, delta: BigInt(points).toString(), reason: 'exchange_t2p', txHash });
      await ledgerRepo.save(entry);

      // best-effort: mark any submitted onchain tx as processed
      try {
        const existingTx = await onchainRepo.findOne({ where: { txHash } });
        if (existingTx) {
          existingTx.status = 'processed';
          await onchainRepo.save(existingTx);
        } else {
          const on = onchainRepo.create({ txHash, status: 'processed' });
          await onchainRepo.save(on);
        }
      } catch {}
    });
  }
}


