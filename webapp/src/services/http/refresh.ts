import type { AxiosError, AxiosInstance, AxiosRequestConfig } from "axios";

import { tokenStore, type Tokens } from "./tokenStore";

type RefreshResponse = Tokens;

// Adjust this endpoint to your backend
const REFRESH_PATH = "/auth/refresh";

let isRefreshing = false;
let queued: Array<(token: string | null) => void> = [];

function queue(cb: (token: string | null) => void) {
  queued.push(cb);
}

function flush(token: string | null) {
  queued.forEach((cb) => cb(token));
  queued = [];
}

export function attachRefreshInterceptor(http: AxiosInstance, onLogout: () => void) {
  http.interceptors.response.use(
    (res) => res,
    async (err: AxiosError) => {
      const status = err.response?.status;
      const original = err.config as AxiosRequestConfig & { _retry?: boolean };

      // Only handle 401 once per request
      if (status !== 401 || original._retry) {
        return Promise.reject(err);
      }
      original._retry = true;

      const refreshToken = tokenStore.getRefreshToken();
      if (!refreshToken) {
        tokenStore.clear();
        onLogout();
        return Promise.reject(err);
      }

      // If refresh in progress, wait for it then retry
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          queue((newAccess) => {
            if (!newAccess) return reject(err);
            original.headers = original.headers ?? {};
            original.headers.Authorization = `Bearer ${newAccess}`;
            resolve(http(original));
          });
        });
      }

      isRefreshing = true;

      try {
        // IMPORTANT: call refresh without interceptor recursion:
        const refreshClient = http; // OK because request interceptor adds access token, but refresh only needs refresh token.
        // If your backend requires refresh token in body:
        const resp = await refreshClient.post<RefreshResponse>(REFRESH_PATH, { refreshToken });

        tokenStore.setTokens(resp.data);

        flush(resp.data.accessToken);

        original.headers = original.headers ?? {};
        original.headers.Authorization = `Bearer ${resp.data.accessToken}`;

        return http(original);
      } catch (e) {
        flush(null);
        tokenStore.clear();
        onLogout();
        return Promise.reject(e);
      } finally {
        isRefreshing = false;
      }
    },
  );
}