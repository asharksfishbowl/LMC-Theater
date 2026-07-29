import { NextResponse } from "next/server";

import { requireAdmin, jsonError } from "@/lib/api-utils";
import { getProvider, parseProviderId } from "@/lib/movie-providers";

export async function GET(request: Request) {
  const unauthorized = await requireAdmin();

  if (unauthorized) {
    return unauthorized;
  }

  const url = new URL(request.url);
  const query = url.searchParams.get("q") ?? "";
  const providerId = parseProviderId(url.searchParams.get("provider"));

  if (!providerId) {
    return jsonError("provider is required (manual, amazon, or tmdb)");
  }

  const provider = getProvider(providerId);

  if (!provider) {
    return jsonError("Unknown provider");
  }

  if (!provider.isConfigured()) {
    return jsonError(`${provider.label} is not configured`, 503);
  }

  try {
    const results = await provider.search(query);
    return NextResponse.json({ provider: providerId, results });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Movie search failed";

    return jsonError(message, 502);
  }
}
