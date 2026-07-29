"use client";

import { useState } from "react";

import { AdminPanel } from "@/components/admin/admin-panel";
import { LoginForm } from "@/components/admin/login-form";

type AdminGateProps = {
  initialSessionId?: string;
};

export function AdminGate({ initialSessionId }: AdminGateProps) {
  const [authenticated, setAuthenticated] = useState(false);

  if (!authenticated) {
    return <LoginForm onSuccess={() => setAuthenticated(true)} />;
  }

  return <AdminPanel initialSessionId={initialSessionId} />;
}
