"use client";

import { useCallback, useEffect, useState } from "react";

import type { PublicSession } from "@/types/session";

function posterSrc(path: string | null | undefined) {
  if (!path) {
    return null;
  }

  if (path.startsWith("http")) {
    return path;
  }

  return `https://image.tmdb.org/t/p/w342${path}`;
}

type VoteBallotProps = {
  sessionId: string;
};

export function VoteBallot({ sessionId }: VoteBallotProps) {
  const [session, setSession] = useState<PublicSession | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSession = useCallback(async () => {
    const response = await fetch(`/api/sessions/${sessionId}/public`, {
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error("Session not found");
    }

    const data = await response.json();
    setSession(data.session);

    const picks = new Set<string>(
      data.session.movies
        .filter((movie: { votedByMe: boolean; id: string }) => movie.votedByMe)
        .map((movie: { id: string }) => movie.id),
    );

    setSelected(picks);
  }, [sessionId]);

  useEffect(() => {
    loadSession()
      .catch(() => setError("Could not load this session"))
      .finally(() => setLoading(false));
  }, [loadSession]);

  function toggleMovie(movieId: string) {
    if (!session?.canVote) {
      return;
    }

    setSelected((current) => {
      const next = new Set(current);

      if (next.has(movieId)) {
        next.delete(movieId);
      } else {
        next.add(movieId);
      }

      return next;
    });
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (!session?.canVote) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/sessions/${sessionId}/votes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ sessionMovieIds: [...selected] }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Could not submit votes");
        return;
      }

      setSession(data.session);
      setSubmitted(true);
    } catch {
      setError("Could not reach the server");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <p className="text-center text-theater-muted">Loading ballot…</p>;
  }

  if (error && !session) {
    return (
      <p className="text-center text-theater-danger" role="alert">
        {error}
      </p>
    );
  }

  if (!session) {
    return null;
  }

  const statusMessage =
    session.status === "draft"
      ? "Voting has not started yet. Check back when the organizer opens the ballot."
      : session.status === "closed"
        ? "Voting is closed for this session."
        : !session.canVote
          ? `All ${session.viewerCount} voter slots are full. You can view the ballot but cannot vote.`
          : null;

  return (
    <div className="space-y-6">
      <div className="theater-panel rounded-2xl p-5 text-center">
        <p className="theater-label mb-1">{session.title}</p>
        <p className="text-sm text-theater-muted">
          {session.votersParticipated}/{session.viewerCount} voters participated
        </p>
        {session.status === "open" ? (
          <p className="mt-2 text-sm text-theater-gold">Voting is open</p>
        ) : null}
      </div>

      {statusMessage ? (
        <p className="rounded-xl border border-theater-border bg-black/30 p-4 text-center text-sm text-theater-muted">
          {statusMessage}
        </p>
      ) : null}

      {submitted ? (
        <p className="text-center text-theater-gold">
          Your votes are in — thanks for playing along tonight.
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-3">
        {session.movies.map((movie) => {
          const src = posterSrc(movie.posterPath);
          const checked = selected.has(movie.id);

          return (
            <label
              key={movie.id}
              className={`flex cursor-pointer gap-4 rounded-xl border p-4 transition-colors ${
                checked
                  ? "border-theater-gold bg-theater-gold/10"
                  : "border-theater-border bg-black/30"
              } ${!session.canVote ? "cursor-default opacity-80" : ""}`}
            >
              <input
                type="checkbox"
                checked={checked}
                disabled={!session.canVote}
                onChange={() => toggleMovie(movie.id)}
                className="mt-1 h-5 w-5 accent-[var(--theater-gold)]"
              />
              {src ? (
                <img
                  src={src}
                  alt=""
                  className="h-20 w-14 shrink-0 rounded object-cover"
                />
              ) : (
                <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded bg-theater-panel text-xs text-theater-muted">
                  N/A
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-medium text-theater-cream">{movie.title}</p>
                {movie.overview ? (
                  <p className="mt-1 line-clamp-2 text-sm text-theater-muted">
                    {movie.overview}
                  </p>
                ) : null}
                <p className="mt-2 text-xs text-theater-gold-dim">
                  {movie.voteCount} vote{movie.voteCount === 1 ? "" : "s"}
                </p>
              </div>
            </label>
          );
        })}

        {session.canVote ? (
          <>
            {error ? (
              <p className="text-sm text-theater-danger" role="alert">
                {error}
              </p>
            ) : null}
            <p className="text-center text-xs text-theater-muted">
              Approval voting — check every movie you&apos;d watch tonight.
            </p>
            <button
              type="submit"
              disabled={submitting || selected.size === 0}
              className="theater-btn-primary w-full py-3 disabled:opacity-50"
            >
              {submitting ? "Submitting…" : "Submit my votes"}
            </button>
          </>
        ) : null}
      </form>
    </div>
  );
}
