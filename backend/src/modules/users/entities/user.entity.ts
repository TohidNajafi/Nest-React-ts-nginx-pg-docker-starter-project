import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';
import { Role } from '../../../common/enums/role.enum';

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  DISABLED = 'DISABLED',
}

@Entity({ name: 'users' })
export class UserEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  // store normalized email (lowercase) and enforce uniqueness at DB level
  @Index('users_email_unique', { unique: true })
  @Column({ type: 'varchar', length: 190 })
  email!: string;

  // never select password hash by default
  @Column({ type: 'varchar', length: 255, select: false })
  passwordHash!: string;

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.ACTIVE })
  status!: UserStatus;

  @Column({ type: 'int', default: 0 })
  passwordVersion!: number; // useful to invalidate sessions/tokens

  @Column({ type: 'enum', enum: Role, default: Role.USER })
  role!: Role;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  // soft delete for compliance/audit; optional but common in production
  @DeleteDateColumn({ nullable: true })
  deletedAt!: Date | null;
}
