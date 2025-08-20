import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../entities/user.entity';
import { PointBalance } from '../../entities/point-balance.entity';
import { PointLedger } from '../../entities/point-ledger.entity';
import { UsersService } from '../users/users.service';

@Injectable()
export class PointsService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(PointBalance) private readonly balances: Repository<PointBalance>,
    @InjectRepository(PointLedger) private readonly ledger: Repository<PointLedger>,
    private readonly usersService: UsersService,
  ) {}

  async getOrCreateUser(userKey: string, fallbackEmail = 'user@example.com'): Promise<User> {
    return this.usersService.getOrCreateUser(userKey, fallbackEmail);
  }

  async getBalance(user: User): Promise<string> {
    let bal = await this.balances.findOne({ where: { user: { id: user.id } }, relations: ['user'] });
    if (!bal) {
      bal = this.balances.create({ user, balance: '0' });
      await this.balances.save(bal);
    }
    return bal.balance;
  }

  async grant(user: User, amount: string, refId?: string): Promise<{ balance: string }> {
    return await this.balances.manager.transaction(async (tx) => {
      const balRepo = tx.getRepository(PointBalance);
      const ledgerRepo = tx.getRepository(PointLedger);

    let bal = await balRepo.findOne({ where: { user: { id: user.id } } });
      if (!bal) {
        bal = balRepo.create({ user, balance: '0' });
      }

      const next = (BigInt(bal.balance ?? '0') + BigInt(amount)).toString();
      bal.balance = next;
      await balRepo.save(bal);

      const entry = ledgerRepo.create({ user, delta: BigInt(amount).toString(), reason: 'grant', refId });
      await ledgerRepo.save(entry);

      return { balance: next };
    });
  }
}


