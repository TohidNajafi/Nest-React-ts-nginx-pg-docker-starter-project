import { http } from "@/services/http/client";
import { tokenStore } from "@/services/http/tokenStore";
import type { LoginDto, LoginResponse } from "./types";

export const authService = {
  async login(dto: LoginDto): Promise<LoginResponse> {
    const response = await http.post<LoginResponse>("/auth/login", dto);
    
    // Store tokens
    tokenStore.setTokens({
      accessToken: response.data.accessToken,
      refreshToken: response.data.refreshToken,
    });
    
    return response.data;
  },

  async logout(): Promise<void> {
    try {
      await http.post("/auth/logout");
    } catch (error) {
      // Even if API call fails, clear local tokens
      console.error("Logout API call failed:", error);
    } finally {
      tokenStore.clear();
    }
  },

  async logoutAll(): Promise<void> {
    try {
      await http.post("/auth/logout-all");
    } catch (error) {
      console.error("Logout all API call failed:", error);
    } finally {
      tokenStore.clear();
    }
  },
};

