// src/app/routes.tsx
import { createBrowserRouter, Navigate } from "react-router-dom";

import { AppLayout } from "@/components/layout/AppLayout";
import { RequireAuth } from "@/features/auth/components/RequireAuth";
import { HomePage } from "@/pages/Home/Home.page";
import { LoginPage } from "@/pages/Login/Login.page";
import { NotFoundPage } from "@/pages/NotFound/NotFound.page";
import { ProfilePage } from "@/pages/Profile/Profile.page";

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      // Public routes
      { path: "/login", element: <LoginPage /> },
      { path: "/", element: <HomePage /> },
      { path: "/home", element: <Navigate to="/" replace /> },

      // Protected routes - all children require authentication
      {
        element: <RequireAuth />,
        children: [
          { path: "/app", element: <div>Protected area</div> },
          { path: "/profile", element: <ProfilePage /> },
        ],
      },

      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

