import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('governance_proposals')
export class GovernanceProposal {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', unique: true })
  proposalId!: string; // uint256 as string

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'varchar' })
  descriptionHash!: string; // bytes32 hex

  @Column({ type: 'text' })
  targetsJson!: string; // JSON.stringify(address[])

  @Column({ type: 'text' })
  valuesJson!: string; // JSON.stringify(uint256[])

  @Column({ type: 'text' })
  calldatasJson!: string; // JSON.stringify(bytes[])

  @Column({ type: 'varchar', nullable: true })
  txHash?: string;

  @Column({ type: 'varchar', default: 'proposed' })
  status!: 'proposed' | 'queued' | 'executed' | 'failed';

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}


