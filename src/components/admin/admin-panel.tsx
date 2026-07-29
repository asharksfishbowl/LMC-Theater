"use client";

import { useCallback, useEffect, useState } from "react";

import type { MovieProviderId } from "@/lib/movie-providers/types";
import type {
  MovieProviderInfo,
  MovieSearchResult,
  Session,
} from "@/types/session";

function posterSrc(path: string | null | undefined) {
  if (!path) {
    return null;
  }

  if (path.startsWith("http")) {
    return path;
  }

  return `https://image.tmdb.org/t/p/w185${path}`;
}

function ballotKey(provider: string, externalId: string) {
  return `${provider}:${externalId}`;
}

type AdminPanelProps = {
  initialSessionId?: string;
};

export function AdminPanel({ initialSessionId }: AdminPanelProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [title, setTitle] = useState("Movie Night");
  const [viewerCount, setViewerCount] = useState(5);
  const [providers, setProviders] = useState<MovieProviderInfo[]>([]);
  const [provider, setProvider] = useState<MovieProviderId>("manual");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MovieSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [addingKey, setAddingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingSession, setLoadingSession] = useState(!!initialSessionId);

  const [manualTitle, setManualTitle] = useState("");
  const [manualOverview, setManualOverview] = useState("");
  const [manualPosterUrl, setManualPosterUrl] = useState("");
  const [manualTrailerKey, setManualTrailerKey] = useState("");
  const [amazonContentId, setAmazonContentId] = useState("");
  const [votingAction, setVotingAction] = useState(false);

  const loadSession = useCallback(async (id: string) => {
    const response = await fetch(`/api/sessions/${id}`, {
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error("Could not load session");
    }

    const data = await response.json();
    setSession(data.session);
    setTitle(data.session.title);
    setViewerCount(data.session.viewerCount);
  }, []);

  useEffect(() => {
    fetch("/api/movies/providers", { credentials: "include" })
      .then((response) => response.json())
      .then((data) => {
        const list = data.providers as MovieProviderInfo[];
        setProviders(list);
        const preferred =
          list.find((item) => item.id === "amazon" && item.configured) ??
          list.find((item) => item.id === "manual" && item.configured) ??
          list.find((item) => item.configured);

        if (preferred) {
          setProvider(preferred.id);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!initialSessionId) {
      return;
    }

    loadSession(initialSessionId)
      .catch(() => setError("Session not found"))
      .finally(() => setLoadingSession(false));
  }, [initialSessionId, loadSession]);

  useEffect(() => {
    if (provider === "manual") {
      setResults([]);
      return;
    }

    if (query.trim().length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/movies/search?provider=${provider}&q=${encodeURIComponent(query.trim())}`,
          { credentials: "include" },
        );
        const data = await response.json();

        if (!response.ok) {
          setError(data.error ?? "Search failed");
          setResults([]);
          return;
        }

        setResults(data.results);
      } catch {
        setError("Search request failed");
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [query, provider]);

  async function handleCreateSession(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const response = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ title, viewerCount }),
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.error ?? "Could not create session");
      return;
    }

    setSession(data.session);
    window.history.replaceState(null, "", `/admin?session=${data.session.id}`);
  }

  async function handleSaveSettings() {
    if (!session) {
      return;
    }

    setError(null);

    const response = await fetch(`/api/sessions/${session.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ title, viewerCount }),
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.error ?? "Could not update session");
      return;
    }

    setSession(data.session);
  }

  async function addMoviePayload(body: Record<string, unknown>) {
    if (!session) {
      return;
    }

    setError(null);

    const response = await fetch(`/api/sessions/${session.id}/movies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.error ?? "Could not add movie");
      return;
    }

    setSession(data.session);
  }

  async function handleAddFromProvider(
    providerId: MovieProviderId,
    externalId: string,
  ) {
    const key = ballotKey(providerId, externalId);
    setAddingKey(key);

    try {
      await addMoviePayload({ provider: providerId, externalId });
    } finally {
      setAddingKey(null);
    }
  }

  async function handleAddManual(event: React.FormEvent) {
    event.preventDefault();

    if (!manualTitle.trim()) {
      setError("Title is required");
      return;
    }

    setAddingKey("manual:new");

    try {
      await addMoviePayload({
        provider: "manual",
        externalId: "",
        title: manualTitle,
        overview: manualOverview,
        posterUrl: manualPosterUrl,
        trailerYoutubeKey: manualTrailerKey,
      });
      setManualTitle("");
      setManualOverview("");
      setManualPosterUrl("");
      setManualTrailerKey("");
    } finally {
      setAddingKey(null);
    }
  }

  async function handleAddAmazonById(event: React.FormEvent) {
    event.preventDefault();

    if (!amazonContentId.trim()) {
      setError("Prime Video content ID is required");
      return;
    }

    await handleAddFromProvider("amazon", amazonContentId.trim());
    setAmazonContentId("");
  }

  async function handleOpenVoting() {
    if (!session) {
      return;
    }

    setVotingAction(true);
    setError(null);

    try {
      const response = await fetch(`/api/sessions/${session.id}/open`, {
        method: "POST",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Could not open voting");
        return;
      }

      setSession(data.session);
    } finally {
      setVotingAction(false);
    }
  }

  async function handleCloseVoting() {
    if (!session) {
      return;
    }

    setVotingAction(true);
    setError(null);

    try {
      const response = await fetch(`/api/sessions/${session.id}/close`, {
        method: "POST",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Could not close voting");
        return;
      }

      setSession(data.session);
    } finally {
      setVotingAction(false);
    }
  }

  async function handleRemoveMovie(sessionMovieId: string) {
    if (!session) {
      return;
    }

    setError(null);

    const response = await fetch(
      `/api/sessions/${session.id}/movies?sessionMovieId=${sessionMovieId}`,
      { method: "DELETE", credentials: "include" },
    );

    const data = await response.json();

    if (!response.ok) {
      setError(data.error ?? "Could not remove movie");
      return;
    }

    setSession(data.session);
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", {
      method: "POST",
      credentials: "include",
    });
    window.location.reload();
  }

  if (loadingSession) {
    return <p className="text-theater-muted">Loading session…</p>;
  }

  if (!session) {
    return (
      <form
        onSubmit={handleCreateSession}
        className="theater-panel w-full max-w-lg rounded-2xl p-8"
      >
        <h2 className="font-display text-xl font-semibold text-theater-cream">
          New session
        </h2>
        <label className="mt-6 block text-sm text-theater-muted" htmlFor="title">
          Session title
        </label>
        <input
          id="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="theater-input mt-2"
        />
        <label className="mt-4 block text-sm text-theater-muted" htmlFor="viewers">
          Number of voters
        </label>
        <input
          id="viewers"
          type="number"
          min={1}
          max={20}
          value={viewerCount}
          onChange={(event) => setViewerCount(Number(event.target.value))}
          className="theater-input mt-2"
        />
        {error ? <p className="mt-4 text-sm text-theater-danger">{error}</p> : null}
        <button
          type="submit"
          className="theater-btn-primary mt-6 w-full py-3"
        >
          Create session
        </button>
      </form>
    );
  }

  const onBallot = new Set(
    session.movies.map((movie) => ballotKey(movie.provider, movie.externalId)),
  );

  const configuredProviders = providers.filter((item) => item.configured);
  const isDraft = session.status === "draft";
  const voteUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/vote/${session.id}`
      : `/vote/${session.id}`;

  return (
    <div className="flex w-full max-w-4xl flex-col gap-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="theater-label capitalize">{session.status} session</p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-theater-cream">
            {session.title}
          </h2>
          <p className="mt-1 text-sm text-theater-muted">
            {session.movies.length} movie{session.movies.length === 1 ? "" : "s"}{" "}
            · {session.viewerCount} voters
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="theater-btn-ghost text-sm"
        >
          Sign out
        </button>
      </header>

      {isDraft ? (
      <section className="theater-panel rounded-2xl p-6">
        <h3 className="font-medium">Session settings</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm text-theater-muted" htmlFor="edit-title">
              Title
            </label>
            <input
              id="edit-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="theater-input mt-1"
            />
          </div>
          <div>
            <label className="text-sm text-theater-muted" htmlFor="edit-viewers">
              Voters
            </label>
            <input
              id="edit-viewers"
              type="number"
              min={1}
              max={20}
              value={viewerCount}
              onChange={(event) => setViewerCount(Number(event.target.value))}
              className="theater-input mt-1"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={handleSaveSettings}
          className="theater-btn-ghost mt-4 text-sm"
        >
          Save settings
        </button>
      </section>
      ) : null}

      <section className="theater-panel rounded-2xl p-6">
        <h3 className="font-display font-medium text-theater-gold">Ballot</h3>
        {session.movies.length === 0 ? (
          <p className="mt-3 text-theater-muted">
            Add movies using Manual entry or Prime Video below.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {session.movies.map((movie) => {
              const src = posterSrc(movie.posterPath);

              return (
                <li
                  key={movie.id}
                  className="flex items-center gap-4 rounded-xl border border-theater-border bg-black/30 p-3"
                >
                  {src ? (
                    <img
                      src={src}
                      alt=""
                      className="h-16 w-11 rounded object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-11 items-center justify-center rounded bg-theater-panel text-xs text-theater-muted">
                      N/A
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{movie.title}</p>
                    <p className="text-xs text-theater-muted">
                      {movie.provider} · {movie.externalId}
                    </p>
                    {movie.overview ? (
                      <p className="line-clamp-2 text-sm text-theater-muted">
                        {movie.overview}
                      </p>
                    ) : null}
                  </div>
                  {isDraft ? (
                  <button
                    type="button"
                    onClick={() => handleRemoveMovie(movie.id)}
                    className="shrink-0 text-sm text-theater-danger"
                  >
                    Remove
                  </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="theater-panel rounded-2xl p-6">
        <h3 className="font-display font-medium text-theater-gold">Voting</h3>
        {session.status === "draft" ? (
          <div className="mt-4">
            <p className="text-sm text-theater-muted">
              Open voting when the ballot is ready. Share the vote link with
              phones on your home Wi‑Fi.
            </p>
            <button
              type="button"
              disabled={votingAction || session.movies.length === 0}
              onClick={handleOpenVoting}
              className="theater-btn-primary mt-4 disabled:opacity-50"
            >
              {votingAction ? "Opening…" : "Open voting"}
            </button>
          </div>
        ) : null}
        {session.status === "open" ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm text-theater-muted">
              Share this link with voters:
            </p>
            <code className="block break-all rounded-lg border border-theater-border bg-black/40 p-3 text-sm text-theater-gold-bright">
              {voteUrl}
            </code>
            <button
              type="button"
              disabled={votingAction}
              onClick={handleCloseVoting}
              className="theater-btn-ghost"
            >
              {votingAction ? "Closing…" : "Close voting"}
            </button>
          </div>
        ) : null}
        {session.status === "closed" || session.status === "scheduled" ? (
          <p className="mt-4 text-sm text-theater-muted">
            Voting is closed.
          </p>
        ) : null}
      </section>

      {isDraft ? (
      <section className="theater-panel rounded-2xl p-6">
        <h3 className="font-display font-medium text-theater-gold">Add movies</h3>
        <div className="mt-4 flex flex-wrap gap-2">
          {configuredProviders.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setProvider(item.id)}
              className={`text-sm ${
                provider === item.id ? "theater-chip-active" : "theater-chip"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {provider === "manual" ? (
          <form onSubmit={handleAddManual} className="mt-6 space-y-4">
            <p className="text-sm text-theater-muted">
              No API key needed — enter movie details directly.
            </p>
            <input
              value={manualTitle}
              onChange={(event) => setManualTitle(event.target.value)}
              placeholder="Title *"
              className="theater-input"
            />
            <textarea
              value={manualOverview}
              onChange={(event) => setManualOverview(event.target.value)}
              placeholder="Overview"
              rows={3}
              className="theater-input"
            />
            <input
              value={manualPosterUrl}
              onChange={(event) => setManualPosterUrl(event.target.value)}
              placeholder="Poster image URL"
              className="theater-input"
            />
            <input
              value={manualTrailerKey}
              onChange={(event) => setManualTrailerKey(event.target.value)}
              placeholder="YouTube trailer key"
              className="theater-input"
            />
            <button
              type="submit"
              disabled={addingKey === "manual:new"}
              className="theater-btn-primary disabled:opacity-50"
            >
              {addingKey === "manual:new" ? "Adding…" : "Add to ballot"}
            </button>
          </form>
        ) : null}

        {provider === "amazon" ? (
          <div className="mt-6 space-y-6">
            <p className="text-sm text-theater-muted">
              Uses{" "}
              <a
                href="https://videocentral.amazon.com/support/developer-apis"
                className="text-theater-gold underline"
                target="_blank"
                rel="noreferrer"
              >
                Prime Video Content APIs
              </a>{" "}
              when configured, or <code className="text-theater-cream">data/amazon-catalog.json</code>.
            </p>
            <form onSubmit={handleAddAmazonById} className="flex flex-wrap gap-3">
              <input
                value={amazonContentId}
                onChange={(event) => setAmazonContentId(event.target.value)}
                placeholder="Prime Video content ID (GetAvails identifier)"
                className="theater-input min-w-0 flex-1"
              />
              <button
                type="submit"
                className="theater-btn-primary"
              >
                Add by ID
              </button>
            </form>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search catalog by title…"
              className="theater-input"
            />
          </div>
        ) : null}

        {provider === "tmdb" ? (
          <div className="mt-6">
            <p className="mb-4 text-sm text-theater-muted">
              Requires <code className="text-theater-cream">TMDB_API_KEY</code> in .env.
            </p>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by title…"
              className="theater-input"
            />
          </div>
        ) : null}

        {provider !== "manual" ? (
          <>
            {searching ? (
              <p className="mt-3 text-sm text-theater-muted">Searching…</p>
            ) : null}
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {results.map((movie) => {
                const src = posterSrc(movie.posterUrl);
                const key = ballotKey(movie.provider, movie.id);
                const added = onBallot.has(key);
                const isPreview =
                  movie.id.startsWith("preview:") ||
                  movie.id.startsWith("lookup:");

                return (
                  <li
                    key={`${movie.provider}-${movie.id}`}
                    className="flex gap-3 rounded-xl border border-theater-border bg-black/30 p-3"
                  >
                    {src ? (
                      <img
                        src={src}
                        alt=""
                        className="h-20 w-14 rounded object-cover"
                      />
                    ) : (
                      <div className="flex h-20 w-14 items-center justify-center rounded bg-theater-panel text-xs text-theater-muted">
                        N/A
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium leading-tight">{movie.title}</p>
                      {movie.releaseDate ? (
                        <p className="text-xs text-theater-muted">
                          {movie.releaseDate}
                        </p>
                      ) : null}
                      {movie.overview ? (
                        <p className="mt-1 line-clamp-2 text-xs text-theater-muted">
                          {movie.overview}
                        </p>
                      ) : null}
                      {!isPreview ? (
                        <button
                          type="button"
                          disabled={added || addingKey === key}
                          onClick={() =>
                            handleAddFromProvider(movie.provider, movie.id)
                          }
                          className="theater-btn-primary mt-2 px-3 py-1 text-sm disabled:opacity-40"
                        >
                          {added
                            ? "On ballot"
                            : addingKey === key
                              ? "Adding…"
                              : "Add to ballot"}
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        ) : null}

        {error ? <p className="mt-4 text-sm text-theater-danger">{error}</p> : null}
      </section>
      ) : null}
    </div>
  );
}
