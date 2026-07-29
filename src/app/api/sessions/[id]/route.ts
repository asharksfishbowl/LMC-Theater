import { NextResponse } from "next/server";

import { requireAdmin, jsonError } from "@/lib/api-utils";
import { getSession, updateSession } from "@/lib/sessions";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const unauthorized = await requireAdmin();

  if (unauthorized) {
    return unauthorized;
  }

  const { id } = await context.params;
  const session = await getSession(id);

  if (!session) {
    return jsonError("Session not found", 404);
  }

  return NextResponse.json({ session });
}

export async function PATCH(request: Request, context: RouteContext) {
  const unauthorized = await requireAdmin();

  if (unauthorized) {
    return unauthorized;
  }

  const { id } = await context.params;

  let body: { title?: string; viewerCount?: number };

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  if (body.viewerCount !== undefined) {
    const count = Number(body.viewerCount);

    if (!Number.isFinite(count) || count < 1 || count > 20) {
      return jsonError("viewerCount must be between 1 and 20");
    }

    body.viewerCount = count;
  }

  try {
    const session = await updateSession(id, body);

    if (!session) {
      return jsonError("Session not found", 404);
    }

    return NextResponse.json({ session });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update session";

    return jsonError(message, 400);
  }
}
