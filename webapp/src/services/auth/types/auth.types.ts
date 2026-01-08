export type LoginDto = {
  email: string;
  password: string;
  deviceName?: string;
};

export type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
  refreshExpiresIn: string;
  sessionId: string;
};

export type LogoutResponse = {
  loggedOut: boolean;
};

export type LogoutAllResponse = {
  loggedOutAll: boolean;
};

