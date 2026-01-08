import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { AccessTokenPayload } from '../types/jwt-payload';
import { UsersRepository } from '../../users/repositories/users.repository';
import { UserStatus } from '../../users/entities/user.entity';

@Injectable()
export class JwtAccessStrategy extends PassportStrategy(Strategy, 'jwt-access') {
  constructor(
    config: ConfigService,
    private readonly usersRepo: UsersRepository,
  ) {
    const secret = config.get<string>('jwt.accessSecret');
    if (!secret) {
      throw new Error('JWT_ACCESS_SECRET is not configured');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: secret,
    });
  }

  async validate(payload: AccessTokenPayload) {
    // Minimal validation: user exists + still active + passwordVersion matches
    const user = await this.usersRepo.findById(payload.sub);
    if (!user) throw new UnauthorizedException('Invalid token');
    if (user.status !== UserStatus.ACTIVE) throw new UnauthorizedException('User disabled');
    if (user.passwordVersion !== payload.pv) throw new UnauthorizedException('Token expired');

    return { userId: user.id, sessionId: payload.sid, role: payload.role };
  }
}
