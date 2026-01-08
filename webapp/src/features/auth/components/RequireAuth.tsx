import type { ReactNode } from "react";
import { Navigate, Outlet } from "react-router-dom";

import { tokenStore } from "@/services/http/tokenStore";

export function RequireAuth({ children }: { children?: ReactNode }) {
  const token = tokenStore.getAccessToken();
  if (!token) return <Navigate to="/login" replace />;
  return children ? <>{children}</> : <Outlet />;
}