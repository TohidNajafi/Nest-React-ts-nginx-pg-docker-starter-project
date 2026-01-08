import { Body, Controller, Get, Headers, Ip, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { AccessGuard } from './guards/access.guard';
import { Public } from 'src/common/decorators/public.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  login(@Body() dto: LoginDto, @Ip() ip: string, @Req() req: Request) {
    return this.auth.login(dto, {
      ip,
      userAgent: req.headers['user-agent']?.toString(),
    });
  }

  @Public()
  @Post('refresh')
  refresh(@Body() body: Partial<RefreshDto>, @Headers('x-refresh-token') xRefresh?: string) {
    const refreshToken = body?.refreshToken ?? xRefresh;
    if (!refreshToken) return { error: 'refreshToken required' }; // keep it simple; add proper validation if you want

    return this.auth.refresh({ refreshToken });
  }

  @UseGuards(AccessGuard)
  @Post('logout')
  logout(@Req() req: any) {
    return this.auth.logoutCurrent(req.user.userId, req.user.sessionId);
  }

  @UseGuards(AccessGuard)
  @Post('logout-all')
  logoutAll(@Req() req: any) {
    // If you want to keep current session active, pass exceptSessionId=req.user.sessionId
    return this.auth.logoutAll(req.user.userId);
  }

  @UseGuards(AccessGuard)
  @Get('sessions')
  sessions(@Req() req: any) {
    return this.auth.listSessions(req.user.userId);
  }

  @UseGuards(AccessGuard)
  @Post('sessions/revoke')
  revoke(@Req() req: any, @Body() body: { sessionId: string }) {
    return this.auth.revokeSession(req.user.userId, body.sessionId);
  }
}
