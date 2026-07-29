import { NextResponse } from "next/server";

import { requireAdmin, jsonError } from "@/lib/api-utils";
import { env } from "@/lib/env";
import { createSession } from "@/lib/sessions";

export async function POST(request: Request) {
  const unauthorized = await requireAdmin();

  if (unauthorized) {
    return unauthorized;
  }

  let body: { title?: string; viewerCount?: number };

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const title = body.title?.trim();

  if (!title) {
    return jsonError("title is required");
  }

  const viewerCount =
    body.viewerCount !== undefined
      ? Number(body.viewerCount)
      : env.defaultViewerCount;

  if (!Number.isFinite(viewerCount) || viewerCount < 1 || viewerCount > 20) {
    return jsonError("viewerCount must be between 1 and 20");
  }

  try {
    const session = await createSession(title, viewerCount);
    return NextResponse.json({ session }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create session";

    return jsonError(message, 500);
  }
}
