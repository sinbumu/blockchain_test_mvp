import { Body, Controller, Get, Headers, Post, BadRequestException } from '@nestjs/common';
import { IsString, Matches } from 'class-validator';
import { PointsService } from './points.service';

class GrantDto {
  @IsString()
  @Matches(/^[0-9]+$/)
  amount!: string;
}

@Controller('points')
export class PointsController {
  constructor(private readonly points: PointsService) {}

  @Get('balance')
  async balance(@Headers('x-user-id') userId: string) {
    const user = await this.points.getOrCreateUser(userId || 'demo-user');
    const balance = await this.points.getBalance(user);
    return { userId: user.id, balance };
  }

  @Post('grant')
  async grant(@Headers('x-user-id') userId: string, @Body() body: GrantDto) {
    const user = await this.points.getOrCreateUser(userId || 'demo-user');
    if (!body?.amount) throw new BadRequestException('amount required');
    const result = await this.points.grant(user, body.amount);
    return { userId: user.id, balance: result.balance };
  }
}


