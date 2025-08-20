import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../entities/user.entity';
import { Wallet } from '../../entities/wallet.entity';
import { PointBalance } from '../../entities/point-balance.entity';
import { PointLedger } from '../../entities/point-ledger.entity';
import { OnchainTx } from '../../entities/onchain-tx.entity';
import { TokenService } from '../token/token.service';
import { PointsService } from '../points/points.service';
import { ExchangeOrder } from '../../entities/exchange-order.entity';

@Injectable()
export class ExchangeService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Wallet) private readonly wallets: Repository<Wallet>,
    @InjectRepository(PointBalance) private readonly balances: Repository<PointBalance>,
    @InjectRepository(PointLedger) private readonly ledger: Repository<PointLedger>,
    @InjectRepository(OnchainTx) private readonly onchain: Repository<OnchainTx>,
    @InjectRepository(ExchangeOrder) private readonly orders: Repository<ExchangeOrder>,
    private readonly token: TokenService,
    private readonly pointsService: PointsService,
  ) {}

  async pointsToToken(userId: string, points: string) {
    if (BigInt(points) <= 0n) throw new BadRequestException('points must be > 0');

    const user = await this.pointsService.getOrCreateUser(userId);

    let wallet = await this.wallets.findOne({ where: { user: { id: user.id } }, relations: ['user'] });
    if (!wallet) {
      const newAddr = this.token.web3.eth.accounts.create().address;
      wallet = this.wallets.create({ user, address: newAddr });
      await this.wallets.save(wallet);
    }

    // Use on-chain exchange rate from RedeemVault for governance consistency
    const rateStr = String(await this.token.vault().methods.exchangeRate().call());
    const rate = BigInt(rateStr as string);
    const tokensBI = BigInt(points) / rate; // floor division
    if (tokensBI <= 0n) throw new BadRequestException('points below 1 token');
    const tokenAmount = tokensBI.toString();
    const usedPointsBI = tokensBI * rate; // only deduct used points, keep remainder

    return await this.balances.manager.transaction(async (tx) => {
      const balRepo = tx.getRepository(PointBalance);
      const ledgerRepo = tx.getRepository(PointLedger);
      const onchainRepo = tx.getRepository(OnchainTx);

      // load or init balance
      let bal = await balRepo.findOne({ where: { user: { id: user.id } }, relations: ['user'] });
      if (!bal) bal = balRepo.create({ user, balance: '0' });
      if (BigInt(bal.balance) < usedPointsBI) throw new BadRequestException('insufficient points');

      // deduct only the used points
      bal.balance = (BigInt(bal.balance) - usedPointsBI).toString();
      await balRepo.save(bal);

      // create ledger (pending)
      const entry = ledgerRepo.create({ user, delta: ('-' + usedPointsBI.toString()) as string, reason: 'exchange_p2t' });
      await ledgerRepo.save(entry);

      // call mint via web3
      const gov = this.token.govToken();
      const from = this.token.operator.address;
      const mintTx = await gov.methods.mint(wallet.address, tokenAmount).send({ from });

      // onchain log
      const on = onchainRepo.create({ txHash: mintTx.transactionHash, status: 'mined' });
      await onchainRepo.save(on);

      // update ledger with txHash
      entry.txHash = mintTx.transactionHash;
      await ledgerRepo.save(entry);

      return { tokenMinted: tokenAmount, txHash: mintTx.transactionHash, newPointBalance: bal.balance };
    });
  }

  async tokenToPoints(userId: string, tokens: string) {
    if (BigInt(tokens) <= 0n) throw new BadRequestException('tokens must be > 0');

    const user = await this.pointsService.getOrCreateUser(userId);
    let wallet = await this.wallets.findOne({ where: { user: { id: user.id } }, relations: ['user'] });
    if (!wallet) {
      const newAddr = this.token.web3.eth.accounts.create().address;
      wallet = this.wallets.create({ user, address: newAddr });
      await this.wallets.save(wallet);
    }

    // compute expected points using on-chain rate for transparency
    const rateStr = String(await this.token.vault().methods.exchangeRate().call());
    const rate = BigInt(rateStr as string);
    const expectedPoints = (BigInt(tokens) * rate).toString();

    // create order pending
    const order = this.orders.create({ user, tokenAmount: tokens, points: expectedPoints, status: 'pending' });
    await this.orders.save(order);

    // operator transfers user's token to vault and deposit
    const gov = this.token.govToken();
    const vault = this.token.vault();
    const from = this.token.operator.address;

    // naive approve (operator approves vault to spend its own tokens), or assume user pre-approved
    await gov.methods.approve(vault.options.address, tokens).send({ from });
    const tx = await vault.methods.deposit(tokens).send({ from });

    const on = this.onchain.create({ txHash: tx.transactionHash, status: 'submitted' });
    await this.onchain.save(on);

    // link order with tx (will be completed by listener)
    return { onchainTxHash: tx.transactionHash, expectedPoints };
  }
}


