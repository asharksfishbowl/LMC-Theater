import { NextResponse } from "next/server";

import { requireAdmin, jsonError } from "@/lib/api-utils";
import { parseProviderId } from "@/lib/movie-providers";
import type { ManualMovieInput } from "@/lib/movie-providers/types";
import { addMovieToSession, removeMovieFromSession } from "@/lib/sessions";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const unauthorized = await requireAdmin();

  if (unauthorized) {
    return unauthorized;
  }

  const { id } = await context.params;

  let body: {
    provider?: string;
    externalId?: string;
    title?: string;
    overview?: string;
    posterUrl?: string;
    trailerYoutubeKey?: string;
  };

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const providerId = parseProviderId(body.provider);

  if (!providerId) {
    return jsonError("provider is required (manual, amazon, or tmdb)");
  }

  const externalId = body.externalId?.trim() ?? "";

  if (providerId !== "manual" && !externalId) {
    return jsonError("externalId is required");
  }

  const manual: ManualMovieInput | undefined =
    providerId === "manual"
      ? {
          title: body.title ?? "",
          overview: body.overview,
          posterUrl: body.posterUrl,
          trailerYoutubeKey: body.trailerYoutubeKey,
        }
      : undefined;

  try {
    const session = await addMovieToSession(
      id,
      providerId,
      externalId,
      manual,
    );

    if (!session) {
      return jsonError("Session not found", 404);
    }

    return NextResponse.json({ session }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to add movie";

    const status =
      message.includes("API") || message.includes("configured") ? 502 : 400;

    return jsonError(message, status);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const unauthorized = await requireAdmin();

  if (unauthorized) {
    return unauthorized;
  }

  const { id } = await context.params;
  const sessionMovieId = new URL(request.url).searchParams.get(
    "sessionMovieId",
  );

  if (!sessionMovieId) {
    return jsonError("sessionMovieId is required");
  }

  try {
    const session = await removeMovieFromSession(id, sessionMovieId);

    if (!session) {
      return jsonError("Session not found", 404);
    }

    return NextResponse.json({ session });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to remove movie";

    return jsonError(message, 400);
  }
}
