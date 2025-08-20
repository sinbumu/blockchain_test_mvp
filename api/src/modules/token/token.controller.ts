import { Controller, Get, Headers } from '@nestjs/common';
import { TokenService } from './token.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wallet } from '../../entities/wallet.entity';
import { User } from '../../entities/user.entity';
import { PointsService } from '../points/points.service';

@Controller('token')
export class TokenController {
  constructor(
    private readonly tokenService: TokenService,
    private readonly pointsService: PointsService,
    @InjectRepository(Wallet) private readonly wallets: Repository<Wallet>,
  ) {}

  @Get('addresses')
  getAddresses() {
    return this.tokenService.getAddresses();
  }

  @Get('balance')
  async getTokenBalance(@Headers('x-user-id') userId: string) {
    const user = await this.pointsService.getOrCreateUser(userId || 'demo-user');
    const wallet = await this.wallets.findOne({ where: { user: { id: user.id } }, relations: ['user'] });
    const address = wallet?.address;
    if (!address) return { userId: user.id, tokenBalance: '0' };
    const balance = await this.tokenService.getTokenBalance(address);
    return { userId: user.id, address, tokenBalance: balance };
  }
}


