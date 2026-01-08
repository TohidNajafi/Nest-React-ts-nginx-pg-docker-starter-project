import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';
import { UserEntity } from '../entities/user.entity';

@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly repo: Repository<UserEntity>,
  ) {}

  normalizeEmail(email: string) {
    return email.trim().toLowerCase();
  }

  findById(id: string) {
    return this.repo.findOne({ where: { id } });
  }

  // includes passwordHash (select:false)
  findByIdWithPassword(id: string) {
    return this.repo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.id = :id', { id })
      .getOne();
  }

  findByEmail(email: string) {
    return this.repo.findOne({ where: { email: this.normalizeEmail(email) } });
  }

  findByEmailWithPassword(email: string) {
    const normalized = this.normalizeEmail(email);
    return this.repo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: normalized })
      .getOne();
  }

  create(data: Partial<UserEntity>) {
    return this.repo.create(data);
  }

  save(user: UserEntity) {
    return this.repo.save(user);
  }

  async updateWhere(where: FindOptionsWhere<UserEntity>, patch: Partial<UserEntity>) {
    await this.repo.update(where, patch);
    return this.repo.findOne({ where });
  }

  async softDelete(id: string) {
    await this.repo.softDelete({ id });
    return { deleted: true };
  }

  async list(params: {
    page: number;
    limit: number;
    q?: string;
    sortBy: 'createdAt' | 'name' | 'email';
    order: 'ASC' | 'DESC';
  }) {
    const { page, limit, q, sortBy, order } = params;

    const where: FindOptionsWhere<UserEntity>[] | FindOptionsWhere<UserEntity> =
      q?.trim()
        ? [
            { name: ILike(`%${q.trim()}%`) },
            { email: ILike(`%${q.trim().toLowerCase()}%`) },
          ]
        : {};

    const [items, total] = await this.repo.findAndCount({
      where,
      order: { [sortBy]: order } as any,
      take: limit,
      skip: (page - 1) * limit,
    });

    return { items, total, page, limit };
  }
}
