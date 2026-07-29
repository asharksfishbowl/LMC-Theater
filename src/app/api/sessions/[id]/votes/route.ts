import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api-utils";
import {
  ensureVoterId,
  getVoterId,
  setVoterCookie,
} from "@/lib/voter-auth";
import { getPublicSession, castVotes } from "@/lib/voting";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const voterId = await getVoterId();
  const session = await getPublicSession(id, voterId);

  if (!session) {
    return jsonError("Session not found", 404);
  }

  return NextResponse.json({ session });
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;

  let body: { sessionMovieIds?: string[] };

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  if (!Array.isArray(body.sessionMovieIds)) {
    return jsonError("sessionMovieIds must be an array");
  }

  const voterId = await ensureVoterId();

  try {
    const session = await castVotes(id, voterId, body.sessionMovieIds);

    if (!session) {
      return jsonError("Session not found", 404);
    }

    const response = NextResponse.json({ session });
    setVoterCookie(response, voterId);

    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to cast votes";

    const status = message.includes("not open") || message.includes("full")
      ? 403
      : 400;

    return jsonError(message, status);
  }
}
