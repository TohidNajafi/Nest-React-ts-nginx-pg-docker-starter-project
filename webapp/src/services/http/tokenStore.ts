export type Tokens = {
    accessToken: string;
    refreshToken: string;
  };
  
  const ACCESS_KEY = "access_token";
  const REFRESH_KEY = "refresh_token";
  
  export const tokenStore = {
    getAccessToken(): string | null {
      return localStorage.getItem(ACCESS_KEY);
    },
    getRefreshToken(): string | null {
      return localStorage.getItem(REFRESH_KEY);
    },
    setTokens(tokens: Tokens) {
      localStorage.setItem(ACCESS_KEY, tokens.accessToken);
      localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
    },
    clear() {
      localStorage.removeItem(ACCESS_KEY);
      localStorage.removeItem(REFRESH_KEY);
    },
  };