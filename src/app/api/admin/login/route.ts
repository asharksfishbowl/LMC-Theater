import { NextResponse } from "next/server";

import { setAdminCookie } from "@/lib/admin-auth";
import { jsonError } from "@/lib/api-utils";
import { env } from "@/lib/env";

export async function POST(request: Request) {
  let body: { pin?: string };

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const pin = body.pin?.trim();

  if (!pin) {
    return jsonError("PIN is required");
  }

  if (pin !== env.adminPin) {
    return jsonError("Invalid PIN", 401);
  }

  const response = NextResponse.json({ ok: true });
  setAdminCookie(response);

  return response;
}
