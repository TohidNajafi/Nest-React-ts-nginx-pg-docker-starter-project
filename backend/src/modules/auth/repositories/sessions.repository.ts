import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SessionEntity, SessionStatus } from '../entities/session.entity';

@Injectable()
export class SessionsRepository {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly repo: Repository<SessionEntity>,
  ) {}

  create(data: Partial<SessionEntity>) {
    return this.repo.create(data);
  }

  save(session: SessionEntity) {
    return this.repo.save(session);
  }

  findActiveByIdWithHash(id: string) {
    return this.repo
      .createQueryBuilder('s')
      .addSelect('s.refreshTokenHash')
      .where('s.id = :id', { id })
      .andWhere('s.status = :status', { status: SessionStatus.ACTIVE })
      .getOne();
  }

  listByUser(userId: string) {
    return this.repo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async revokeSession(id: string) {
    await this.repo.update(
      { id },
      { status: SessionStatus.REVOKED, revokedAt: new Date() },
    );
  }

  async revokeAllForUser(userId: string, exceptSessionId?: string) {
    const qb = this.repo
      .createQueryBuilder()
      .update(SessionEntity)
      .set({ status: SessionStatus.REVOKED, revokedAt: new Date() })
      .where('"userId" = :userId', { userId })
      .andWhere('"status" = :status', { status: SessionStatus.ACTIVE });

    if (exceptSessionId) qb.andWhere('"id" != :sid', { sid: exceptSessionId });

    await qb.execute();
  }
}
