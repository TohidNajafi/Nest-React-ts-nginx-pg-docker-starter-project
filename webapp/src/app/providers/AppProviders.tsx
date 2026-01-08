import { useEffect } from "react";
import { RouterProvider } from "react-router-dom";

import { router } from "@/app/routes";
import { http } from "@/services/http/client";
import { attachRefreshInterceptor } from "@/services/http/refresh";
import { tokenStore } from "@/services/http/tokenStore";

export function AppProviders() {
  // Since RouterProvider isn't inside a route component, we can't use useNavigate here.
  // So we handle logout by hard redirect. Clean and brutally effective.
  useEffect(() => {
    attachRefreshInterceptor(http, () => {
      tokenStore.clear();
      window.location.href = "/login";
    });
  }, []);

  return <RouterProvider router={router} />;
}