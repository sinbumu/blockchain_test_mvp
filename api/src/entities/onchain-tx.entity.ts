import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('onchain_txs')
export class OnchainTx {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true })
  txHash!: string;

  @Column({ nullable: true })
  status?: string;

  @CreateDateColumn()
  createdAt!: Date;
}


