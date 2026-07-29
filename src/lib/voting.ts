import { randomUUID } from "node:crypto";

import { and, asc, count, eq, inArray, sql } from "drizzle-orm";

import { sessionMovies, sessions, votes } from "@/db/schema";
import { db, ensureMigrations } from "@/lib/db";
import { env } from "@/lib/env";
import { getSession } from "@/lib/sessions";

export type PublicSessionMovie = {
  id: string;
  title: string;
  posterPath: string | null;
  overview: string | null;
  voteCount: number;
  votedByMe: boolean;
};

export type PublicSession = {
  id: string;
  title: string;
  status: "draft" | "open" | "closed" | "scheduled";
  viewerCount: number;
  votersParticipated: number;
  votingOpensAt: string | null;
  votingClosesAt: string | null;
  voteUrl: string;
  movies: PublicSessionMovie[];
  canVote: boolean;
  isRegisteredVoter: boolean;
};

async function countDistinctVoters(sessionId: string): Promise<number> {
  const row = db.get<{ total: number }>(
    sql`SELECT COUNT(DISTINCT voter_id) AS total FROM votes WHERE session_id = ${sessionId}`,
  );

  return row?.total ?? 0;
}

async function voterHasParticipated(
  sessionId: string,
  voterId: string,
): Promise<boolean> {
  const row = db.get<{ ok: number }>(
    sql`SELECT 1 AS ok FROM votes WHERE session_id = ${sessionId} AND voter_id = ${voterId} LIMIT 1`,
  );

  return Boolean(row?.ok);
}

async function getVoteCountsByMovie(sessionId: string) {
  const rows = await db
    .select({
      sessionMovieId: votes.sessionMovieId,
      voteCount: count(),
    })
    .from(votes)
    .where(eq(votes.sessionId, sessionId))
    .groupBy(votes.sessionMovieId);

  return new Map(rows.map((row) => [row.sessionMovieId, row.voteCount]));
}

async function getVoterMovieIds(sessionId: string, voterId: string) {
  const rows = await db
    .select({ sessionMovieId: votes.sessionMovieId })
    .from(votes)
    .where(and(eq(votes.sessionId, sessionId), eq(votes.voterId, voterId)));

  return new Set(rows.map((row) => row.sessionMovieId));
}

export async function getPublicSession(
  sessionId: string,
  voterId?: string,
): Promise<PublicSession | null> {
  ensureMigrations();

  const session = await db.query.sessions.findFirst({
    where: eq(sessions.id, sessionId),
  });

  if (!session) {
    return null;
  }

  const movies = await db.query.sessionMovies.findMany({
    where: eq(sessionMovies.sessionId, sessionId),
    orderBy: asc(sessionMovies.sortOrder),
  });

  const votersParticipated = await countDistinctVoters(sessionId);
  const voteCounts = await getVoteCountsByMovie(sessionId);
  const myVotes = voterId
    ? await getVoterMovieIds(sessionId, voterId)
    : new Set<string>();

  const isRegisteredVoter = voterId
    ? await voterHasParticipated(sessionId, voterId)
    : false;

  const canVote =
    session.status === "open" &&
    (isRegisteredVoter || votersParticipated < session.viewerCount);

  return {
    id: session.id,
    title: session.title,
    status: session.status,
    viewerCount: session.viewerCount,
    votersParticipated,
    votingOpensAt: session.votingOpensAt,
    votingClosesAt: session.votingClosesAt,
    voteUrl: `${env.baseUrl}/vote/${session.id}`,
    canVote,
    isRegisteredVoter,
    movies: movies.map((movie) => ({
      id: movie.id,
      title: movie.title,
      posterPath: movie.posterPath,
      overview: movie.overview,
      voteCount: voteCounts.get(movie.id) ?? 0,
      votedByMe: myVotes.has(movie.id),
    })),
  };
}

export async function openVoting(sessionId: string) {
  ensureMigrations();

  const session = await getSession(sessionId);

  if (!session) {
    return null;
  }

  if (session.status !== "draft") {
    throw new Error("Only draft sessions can be opened for voting");
  }

  if (session.movies.length === 0) {
    throw new Error("Add at least one movie before opening voting");
  }

  const now = new Date().toISOString();

  await db
    .update(sessions)
    .set({ status: "open", votingOpensAt: now })
    .where(eq(sessions.id, sessionId));

  return getSession(sessionId);
}

export async function closeVoting(sessionId: string) {
  ensureMigrations();

  const session = await getSession(sessionId);

  if (!session) {
    return null;
  }

  if (session.status !== "open") {
    throw new Error("Only open sessions can be closed");
  }

  const now = new Date().toISOString();

  await db
    .update(sessions)
    .set({ status: "closed", votingClosesAt: now })
    .where(eq(sessions.id, sessionId));

  return getSession(sessionId);
}

export async function castVotes(
  sessionId: string,
  voterId: string,
  sessionMovieIds: string[],
) {
  ensureMigrations();

  const session = await getSession(sessionId);

  if (!session) {
    return null;
  }

  if (session.status !== "open") {
    throw new Error("Voting is not open for this session");
  }

  const votersParticipated = await countDistinctVoters(sessionId);
  const isRegistered = await voterHasParticipated(sessionId, voterId);

  if (!isRegistered && votersParticipated >= session.viewerCount) {
    throw new Error("All voter slots are full for this session");
  }

  const uniqueIds = [...new Set(sessionMovieIds)];

  if (uniqueIds.length > 0) {
    const validMovies = await db.query.sessionMovies.findMany({
      where: and(
        eq(sessionMovies.sessionId, sessionId),
        inArray(sessionMovies.id, uniqueIds),
      ),
    });

    if (validMovies.length !== uniqueIds.length) {
      throw new Error("One or more movies are not on this ballot");
    }
  }

  db.transaction(async (tx) => {
    await tx
      .delete(votes)
      .where(and(eq(votes.sessionId, sessionId), eq(votes.voterId, voterId)));

    if (uniqueIds.length > 0) {
      await tx.insert(votes).values(
        uniqueIds.map((sessionMovieId) => ({
          id: randomUUID(),
          sessionId,
          voterId,
          sessionMovieId,
        })),
      );
    }
  });

  return getPublicSession(sessionId, voterId);
}
