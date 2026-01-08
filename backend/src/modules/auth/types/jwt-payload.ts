import { Role } from 'src/common/enums/role.enum';
export type AccessTokenPayload = {
    sub: string;
    sid: string;
    pv: number;
    role: Role;
  };
  
  export type RefreshTokenPayload = {
    sub: string;
    sid: string;
    pv: number;
    rc: number; // rotationCounter snapshot
  };
  