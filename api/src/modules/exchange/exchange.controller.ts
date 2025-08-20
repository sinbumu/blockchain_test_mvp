import { Body, Controller, Headers, Post, BadRequestException } from '@nestjs/common';
import { ExchangeService } from './exchange.service';
import { IsString, Matches } from 'class-validator';

class P2TDto { @IsString() @Matches(/^[0-9]+$/) points!: string }
class T2PDto { @IsString() @Matches(/^[0-9]+$/) tokens!: string }

@Controller('exchange')
export class ExchangeController {
  constructor(private readonly service: ExchangeService) {}

  @Post('points-to-token')
  async pointsToToken(@Headers('x-user-id') userId: string, @Body() body: P2TDto) {
    if (!body?.points) throw new BadRequestException('points required');
    return this.service.pointsToToken(userId || 'demo-user', body.points);
  }

  @Post('token-to-points')
  async tokenToPoints(@Headers('x-user-id') userId: string, @Body() body: T2PDto) {
    if (!body?.tokens) throw new BadRequestException('tokens required');
    return this.service.tokenToPoints(userId || 'demo-user', body.tokens);
  }
}


