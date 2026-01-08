import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { plainToInstance } from 'class-transformer';
import { QueryFailedError } from 'typeorm';
import { UsersRepository } from './repositories/users.repository';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UserResponseDto } from './dto/user.response.dto';
import { UserStatus } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepo: UsersRepository) {}

  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    const email = this.usersRepo.normalizeEmail(dto.email);

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
      // you can tune memory/time cost based on infra
    });

    const user = this.usersRepo.create({
      name: dto.name.trim(),
      email,
      passwordHash,
      status: UserStatus.ACTIVE,
      passwordVersion: 0,
    });

    try {
      const saved = await this.usersRepo.save(user);
      return this.toResponse(saved);
    } catch (e) {
      // unique constraint violation
      if (e instanceof QueryFailedError) {
        throw new ConflictException('Email already exists');
      }
      throw e;
    }
  }

  async list(query: {
    page: number;
    limit: number;
    q?: string;
    sortBy: 'createdAt' | 'name' | 'email';
    order: 'ASC' | 'DESC';
  }) {
    const res = await this.usersRepo.list(query);
    return {
      ...res,
      items: res.items.map((u) => this.toResponse(u)),
    };
  }

  async findOne(id: string): Promise<UserResponseDto> {
    const user = await this.usersRepo.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return this.toResponse(user);
  }

  async update(id: string, dto: UpdateUserDto): Promise<UserResponseDto> {
    const user = await this.usersRepo.findById(id);
    if (!user) throw new NotFoundException('User not found');

    const patch: any = {};
    if (dto.name !== undefined) patch.name = dto.name.trim();
    if (dto.email !== undefined) patch.email = this.usersRepo.normalizeEmail(dto.email);

    try {
      const updated = await this.usersRepo.updateWhere({ id }, patch);
      if (!updated) throw new NotFoundException('User not found');
      return this.toResponse(updated);
    } catch (e) {
      if (e instanceof QueryFailedError) {
        throw new ConflictException('Email already exists');
      }
      throw e;
    }
  }

  async changePassword(id: string, dto: ChangePasswordDto) {
    const user = await this.usersRepo.findByIdWithPassword(id);
    if (!user) throw new NotFoundException('User not found');

    const ok = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!ok) throw new BadRequestException('Current password is invalid');

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password must be different');
    }

    const newHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });

    const updated = await this.usersRepo.updateWhere(
      { id },
      { passwordHash: newHash, passwordVersion: user.passwordVersion + 1 },
    );
    if (!updated) throw new NotFoundException('User not found');

    return { changed: true };
  }

  async disable(id: string): Promise<UserResponseDto> {
    const updated = await this.usersRepo.updateWhere({ id }, { status: UserStatus.DISABLED });
    if (!updated) throw new NotFoundException('User not found');
    return this.toResponse(updated);
  }

  async remove(id: string) {
    // soft delete by default in production systems
    await this.findOne(id);
    return this.usersRepo.softDelete(id);
  }

  private toResponse(user: any): UserResponseDto {
    return plainToInstance(UserResponseDto, user, { excludeExtraneousValues: true });
  }
}
