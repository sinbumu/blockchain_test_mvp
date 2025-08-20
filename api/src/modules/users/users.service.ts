import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../entities/user.entity';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  private isUuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
  }

  async getOrCreateUser(userKey: string, fallbackEmail = 'user@example.com'): Promise<User> {
    let user: User | null = null;
    if (this.isUuid(userKey)) {
      user = await this.users.findOne({ where: { id: userKey } });
    }
    if (!user) {
      const email = userKey && userKey.includes('@') ? userKey : `${userKey || 'user'}@local.test`;
      user = await this.users.findOne({ where: { email } });
      if (!user) {
        user = this.users.create({ email: email || fallbackEmail });
        await this.users.save(user);
      }
    }
    return user;
  }
}


