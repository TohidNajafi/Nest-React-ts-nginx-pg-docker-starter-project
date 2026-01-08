import axios from "axios";


import { tokenStore } from "./tokenStore";
import { env } from "@/app/config/env";

export const http = axios.create({
  baseURL: env.API_BASE_URL,
  timeout: 30_000,
});

http.interceptors.request.use((config) => {
  const token = tokenStore.getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});