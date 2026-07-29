import { randomUUID } from "node:crypto";

import { asc, and, eq } from "drizzle-orm";

import { sessionMovies, sessions } from "@/db/schema";
import { db, ensureMigrations } from "@/lib/db";
import { env } from "@/lib/env";
import {
  detailsFromManualInput,
  manualExternalId,
} from "@/lib/movie-providers/manual";
import { getProvider } from "@/lib/movie-providers";
import type {
  ManualMovieInput,
  MovieProviderId,
} from "@/lib/movie-providers/types";

export type SessionWithMovies = Awaited<ReturnType<typeof getSession>>;

export async function createSession(title: string, viewerCount?: number) {
  ensureMigrations();

  const id = randomUUID();
  const count =
    viewerCount !== undefined && Number.isFinite(viewerCount)
      ? viewerCount
      : env.defaultViewerCount;

  await db.insert(sessions).values({
    id,
    title: title.trim(),
    viewerCount: count,
    status: "draft",
  });

  return getSession(id);
}

export async function getSession(id: string) {
  ensureMigrations();

  const session = await db.query.sessions.findFirst({
    where: eq(sessions.id, id),
  });

  if (!session) {
    return null;
  }

  const movies = await db.query.sessionMovies.findMany({
    where: eq(sessionMovies.sessionId, id),
    orderBy: asc(sessionMovies.sortOrder),
  });

  return { ...session, movies };
}

export async function updateSession(
  id: string,
  data: { title?: string; viewerCount?: number },
) {
  ensureMigrations();

  const session = await getSession(id);

  if (!session) {
    return null;
  }

  if (session.status !== "draft") {
    throw new Error("Only draft sessions can be edited");
  }

  const updates: Partial<typeof sessions.$inferInsert> = {};

  if (data.title !== undefined) {
    updates.title = data.title.trim();
  }

  if (data.viewerCount !== undefined) {
    updates.viewerCount = data.viewerCount;
  }

  if (Object.keys(updates).length > 0) {
    await db.update(sessions).set(updates).where(eq(sessions.id, id));
  }

  return getSession(id);
}

export async function addMovieToSession(
  sessionId: string,
  providerId: MovieProviderId,
  externalId: string,
  manual?: ManualMovieInput,
) {
  ensureMigrations();

  const session = await getSession(sessionId);

  if (!session) {
    return null;
  }

  if (session.status !== "draft") {
    throw new Error("Only draft sessions can be edited");
  }

  if (
    session.movies.some(
      (movie) =>
        movie.provider === providerId && movie.externalId === externalId,
    )
  ) {
    throw new Error("Movie is already on the ballot");
  }

  const provider = getProvider(providerId);

  if (!provider) {
    throw new Error(`Unknown provider: ${providerId}`);
  }

  let details;

  if (providerId === "manual") {
    if (!manual?.title?.trim()) {
      throw new Error("Manual movies require a title");
    }

    const id = externalId.startsWith("manual:")
      ? externalId
      : manualExternalId(manual);

    details = detailsFromManualInput(id, manual);
    externalId = details.id;
  } else {
    if (externalId.startsWith("preview:") || externalId.startsWith("lookup:")) {
      throw new Error("Select a real title or enter a content ID");
    }

    details = await provider.getDetails(externalId);
  }

  const nextSortOrder =
    session.movies.reduce(
      (max, movie) => Math.max(max, movie.sortOrder),
      -1,
    ) + 1;

  await db.insert(sessionMovies).values({
    id: randomUUID(),
    sessionId,
    provider: providerId,
    externalId: details.id,
    title: details.title,
    posterPath: details.posterUrl,
    overview: details.overview,
    trailerYoutubeKey: details.trailerYoutubeKey,
    sortOrder: nextSortOrder,
  });

  return getSession(sessionId);
}

export async function removeMovieFromSession(
  sessionId: string,
  sessionMovieId: string,
) {
  ensureMigrations();

  const session = await getSession(sessionId);

  if (!session) {
    return null;
  }

  if (session.status !== "draft") {
    throw new Error("Only draft sessions can be edited");
  }

  await db
    .delete(sessionMovies)
    .where(
      and(
        eq(sessionMovies.id, sessionMovieId),
        eq(sessionMovies.sessionId, sessionId),
      ),
    );

  return getSession(sessionId);
}
