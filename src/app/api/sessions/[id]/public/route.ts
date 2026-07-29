import { NextResponse } from "next/server";

import { requireAdmin, jsonError } from "@/lib/api-utils";
import { getPublicSession } from "@/lib/voting";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const session = await getPublicSession(id);

  if (!session) {
    return jsonError("Session not found", 404);
  }

  return NextResponse.json({ session });
}
