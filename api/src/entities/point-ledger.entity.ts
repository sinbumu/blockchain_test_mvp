import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from './user.entity';

@Entity('point_ledger')
export class PointLedger {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => User)
  user!: User;

  @Column({ type: 'numeric', precision: 78, scale: 0 })
  delta!: string; // signed numeric stored as string

  @Column({ type: 'varchar' })
  reason!: string; // e.g., 'grant'

  @Column({ type: 'varchar', nullable: true })
  refId?: string;

  @Column({ type: 'varchar', nullable: true })
  txHash?: string;

  @CreateDateColumn()
  createdAt!: Date;
}


