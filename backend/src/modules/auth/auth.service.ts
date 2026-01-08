import {
    BadRequestException,
    Injectable,
    UnauthorizedException,
    ForbiddenException,
  } from '@nestjs/common';
  import { ConfigService } from '@nestjs/config';
  import { JwtService } from '@nestjs/jwt';
  import * as argon2 from 'argon2';
  import { randomUUID } from 'crypto';
  import { UsersRepository } from '../users/repositories/users.repository';
  import { SessionsRepository } from './repositories/sessions.repository';
  import { LoginDto } from './dto/login.dto';
  import { RefreshDto } from './dto/refresh.dto';
  import { AccessTokenPayload, RefreshTokenPayload } from './types/jwt-payload';
  import { SessionStatus } from './entities/session.entity';
  
  @Injectable()
  export class AuthService {
    constructor(
      private readonly config: ConfigService,
      private readonly jwt: JwtService,
      private readonly usersRepo: UsersRepository,
      private readonly sessionsRepo: SessionsRepository,
    ) {}
  
    async login(dto: LoginDto, meta: { ip?: string; userAgent?: string }) {
      const email = dto.email.trim().toLowerCase();
      const userWithPw = await this.usersRepo.findByEmailWithPassword(email);
      if (!userWithPw) throw new UnauthorizedException('Invalid credentials');
  
      const ok = await argon2.verify(userWithPw.passwordHash, dto.password);
      if (!ok) throw new UnauthorizedException('Invalid credentials');
  
      const sessionId = randomUUID();
  
      const refreshTtl = this.config.get<string>('jwt.refreshTtl') ?? '30d';
      const refreshExpiresAt = this.computeExpiryDate(refreshTtl);
  
      // create refresh token with rotationCounter=0
      const refreshPayload: RefreshTokenPayload = {
        sub: userWithPw.id,
        sid: sessionId,
        pv: userWithPw.passwordVersion,
        rc: 0,
      };
  
      const refreshToken = await this.jwt.signAsync(refreshPayload as any, {
        secret: this.config.get<string>('jwt.refreshSecret'),
        expiresIn: refreshTtl,
      } as any);
  
      const refreshTokenHash = await argon2.hash(refreshToken, { type: argon2.argon2id });
  
      const session = this.sessionsRepo.create({
        id: sessionId,
        userId: userWithPw.id,
        refreshTokenHash,
        rotationCounter: 0,
        refreshExpiresAt,
        status: SessionStatus.ACTIVE,
        ip: meta.ip ?? null,
        userAgent: meta.userAgent ?? null,
        deviceName: dto.deviceName?.trim() ?? null,
      });
  
      await this.sessionsRepo.save(session);
  
      const accessToken = await this.signAccessToken(userWithPw.id, sessionId, userWithPw.passwordVersion, userWithPw.role);
  
      return {
        accessToken,
        refreshToken,
        expiresIn: this.config.get<string>('jwt.accessTtl') ?? '15m',
        refreshExpiresIn: refreshTtl,
        sessionId,
      };
    }
  
    async refresh(dto: RefreshDto) {
      let payload: RefreshTokenPayload;
  
      try {
        payload = await this.jwt.verifyAsync(dto.refreshToken, {
          secret: this.config.get<string>('jwt.refreshSecret'),
        });
      } catch {
        throw new UnauthorizedException('Invalid refresh token');
      }
  
      const session = await this.sessionsRepo.findActiveByIdWithHash(payload.sid);
      if (!session) throw new UnauthorizedException('Session not found');
  
      // verify refresh token matches stored hash
      const matches = await argon2.verify(session.refreshTokenHash, dto.refreshToken);
      if (!matches) {
        // token theft or replay: revoke this session
        await this.sessionsRepo.revokeSession(session.id);
        throw new ForbiddenException('Refresh token reuse detected');
      }
  
      // rotation counter check (prevents replay of older refresh tokens)
      if (payload.rc !== session.rotationCounter) {
        await this.sessionsRepo.revokeSession(session.id);
        throw new ForbiddenException('Refresh token replay detected');
      }
  
      // ensure user still valid
      const user = await this.usersRepo.findById(payload.sub);
      if (!user) throw new UnauthorizedException('Invalid refresh token');
      if (user.passwordVersion !== payload.pv) {
        await this.sessionsRepo.revokeSession(session.id);
        throw new UnauthorizedException('Session expired');
      }
  
      // rotate: increment rotationCounter, issue new refresh token
      const newRotation = session.rotationCounter + 1;
      const refreshTtl = this.config.get<string>('jwt.refreshTtl') ?? '30d';
      const refreshExpiresAt = this.computeExpiryDate(refreshTtl);
  
      const newRefreshPayload: RefreshTokenPayload = {
        sub: user.id,
        sid: session.id,
        pv: user.passwordVersion,
        rc: newRotation,
      };
  
      const newRefreshToken = await this.jwt.signAsync(newRefreshPayload as any, {
        secret: this.config.get<string>('jwt.refreshSecret'),
        expiresIn: refreshTtl,
      } as any);
  
      const newHash = await argon2.hash(newRefreshToken, { type: argon2.argon2id });
  
      session.refreshTokenHash = newHash;
      session.rotationCounter = newRotation;
      session.refreshExpiresAt = refreshExpiresAt;
  
      await this.sessionsRepo.save(session);
  
      const accessToken = await this.signAccessToken(user.id, session.id, user.passwordVersion, user.role);
  
      return {
        accessToken,
        refreshToken: newRefreshToken,
        expiresIn: this.config.get<string>('jwt.accessTtl') ?? '15m',
        refreshExpiresIn: refreshTtl,
        sessionId: session.id,
      };
    }
  
    async logoutCurrent(userId: string, sessionId: string) {
      // user explicitly logs out this session
      await this.sessionsRepo.revokeSession(sessionId);
      return { loggedOut: true };
    }
  
    async logoutAll(userId: string, exceptCurrentSessionId?: string) {
      await this.sessionsRepo.revokeAllForUser(userId, exceptCurrentSessionId);
      return { loggedOutAll: true };
    }
  
    async listSessions(userId: string) {
      const sessions = await this.sessionsRepo.listByUser(userId);
      // never expose refreshTokenHash
      return sessions.map((s) => ({
        id: s.id,
        status: s.status,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
        revokedAt: s.revokedAt,
        refreshExpiresAt: s.refreshExpiresAt,
        ip: s.ip,
        userAgent: s.userAgent,
        deviceName: s.deviceName,
      }));
    }
  
    async revokeSession(userId: string, sessionId: string) {
      // ensure the session belongs to user
      const sessions = await this.sessionsRepo.listByUser(userId);
      const owned = sessions.some((s) => s.id === sessionId);
      if (!owned) throw new ForbiddenException('Not your session');
  
      await this.sessionsRepo.revokeSession(sessionId);
      return { revoked: true };
    }
  
    private async signAccessToken(userId: string, sessionId: string, passwordVersion: number, role: string) {
      const accessTtl = this.config.get<string>('jwt.accessTtl') ?? '15m';
      const payload: AccessTokenPayload = { sub: userId, sid: sessionId, pv: passwordVersion, role: role as any };
  
      return this.jwt.signAsync(payload as any, {
        secret: this.config.get<string>('jwt.accessSecret'),
        expiresIn: accessTtl,
      } as any);
    }
  
    private computeExpiryDate(ttl: string): Date {
      // supports "15m", "30d" minimal parsing (good enough). Use ms lib if you want fancy.
      const now = new Date();
      const m = ttl.match(/^(\d+)([smhd])$/);
      if (!m) throw new BadRequestException('Invalid TTL format');
      const n = parseInt(m[1], 10);
      const unit = m[2];
  
      const ms =
        unit === 's' ? n * 1000 :
        unit === 'm' ? n * 60_000 :
        unit === 'h' ? n * 3_600_000 :
        n * 86_400_000; // d
  
      return new Date(now.getTime() + ms);
    }
  }
  