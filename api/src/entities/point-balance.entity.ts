import { Column, CreateDateColumn, Entity, OneToOne, JoinColumn, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from './user.entity';

@Entity('point_balances')
export class PointBalance {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // 각 유저당 하나의 포인트 잔액을 보장
  @OneToOne(() => User, { eager: true })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ type: 'numeric', precision: 78, scale: 0, default: 0 })
  balance!: string; // numeric stored as string

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}


