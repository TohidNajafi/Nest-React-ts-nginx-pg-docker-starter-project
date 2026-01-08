import { Expose } from 'class-transformer';
import { UserStatus } from '../entities/user.entity';

export class UserResponseDto {
  @Expose() id!: string;
  @Expose() name!: string;
  @Expose() email!: string;
  @Expose() status!: UserStatus;
  @Expose() createdAt!: Date;
  @Expose() updatedAt!: Date;
}
