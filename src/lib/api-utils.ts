import { NextResponse } from "next/server";

import { isAdmin } from "@/lib/admin-auth";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function requireAdmin() {
  if (!(await isAdmin())) {
    return jsonError("Unauthorized", 401);
  }

  return null;
}
