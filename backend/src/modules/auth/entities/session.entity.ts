import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    Index,
    ManyToOne,
    JoinColumn,
  } from 'typeorm';
  import { UserEntity } from '../../users/entities/user.entity';
  
  export enum SessionStatus {
    ACTIVE = 'ACTIVE',
    REVOKED = 'REVOKED',
  }
  
  @Entity({ name: 'sessions' })
  export class SessionEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;
  
    @Index()
    @Column({ type: 'uuid' })
    userId!: string;
  
    @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'userId' })
    user!: UserEntity;
  
    // hash of the refresh token (never store refresh token plaintext)
    @Column({ type: 'varchar', length: 255, select: false })
    refreshTokenHash!: string;
  
    // rotation tracking: incremented each refresh
    @Column({ type: 'int', default: 0 })
    rotationCounter!: number;
  
    @Column({ type: 'enum', enum: SessionStatus, default: SessionStatus.ACTIVE })
    status!: SessionStatus;
  
    @Column({ type: 'timestamptz' })
    refreshExpiresAt!: Date;
  
    // useful metadata for user session management
    @Column({ type: 'varchar', length: 255, nullable: true })
    userAgent!: string | null;
  
    @Column({ type: 'varchar', length: 64, nullable: true })
    ip!: string | null;
  
    @Column({ type: 'varchar', length: 64, nullable: true })
    deviceName!: string | null;
  
    @CreateDateColumn()
    createdAt!: Date;
  
    @UpdateDateColumn()
    updatedAt!: Date;
  
    @Column({ type: 'timestamptz', nullable: true })
    revokedAt!: Date | null;
  }
  