import {
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    Injectable,
  } from '@nestjs/common';
  import { Reflector } from '@nestjs/core';
  import { ROLES_KEY } from '../decorators/roles.decorator';
  import { Role } from '../enums/role.enum';
  
  const roleHierarchy: Record<Role, number> = {
    [Role.OWNER]: 3,
    [Role.ADMIN]: 2,
    [Role.USER]: 1,
  };
  
  @Injectable()
  export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}
  
    canActivate(context: ExecutionContext): boolean {
      const requiredRoles =
        this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
          context.getHandler(),
          context.getClass(),
        ]);
  
      if (!requiredRoles || requiredRoles.length === 0) {
        return true;
      }
  
      const { user } = context.switchToHttp().getRequest();
      if (!user) throw new ForbiddenException('No user context');
  
      const userRole: Role = user.role;
      const userLevel = roleHierarchy[userRole];
  
      const allowed = requiredRoles.some(
        (role) => userLevel >= roleHierarchy[role],
      );
  
      if (!allowed) {
        throw new ForbiddenException('Insufficient permissions');
      }
  
      return true;
    }
  }
  