import { env } from "@/lib/env";
import type {
  MovieDetails,
  MovieProvider,
  MovieSearchResult,
} from "@/lib/movie-providers/types";

const TMDB_BASE = "https://api.themoviedb.org/3";

type TmdbSearchResponse = {
  results: Array<{
    id: number;
    title: string;
    release_date?: string;
    poster_path: string | null;
    overview?: string;
  }>;
};

type TmdbMovieDetails = {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
};

type TmdbVideosResponse = {
  results: Array<{
    site: string;
    type: string;
    key: string;
  }>;
};

function posterUrl(path: string | null): string | null {
  return path ? `https://image.tmdb.org/t/p/w342${path}` : null;
}

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}) {
  if (!env.tmdbApiKey) {
    throw new Error("TMDB_API_KEY is not configured");
  }

  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set("api_key", env.tmdbApiKey);

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error(`TMDB request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
}

export const tmdbProvider: MovieProvider = {
  id: "tmdb",
  label: "TMDB",
  isConfigured: () => Boolean(env.tmdbApiKey),
  async search(query: string): Promise<MovieSearchResult[]> {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      return [];
    }

    const data = await tmdbFetch<TmdbSearchResponse>("/search/movie", {
      query: trimmed,
      include_adult: "false",
      language: "en-US",
    });

    return data.results.slice(0, 12).map((movie) => ({
      id: String(movie.id),
      title: movie.title,
      releaseDate: movie.release_date,
      posterUrl: posterUrl(movie.poster_path),
      overview: movie.overview,
      provider: "tmdb",
    }));
  },
  async getDetails(externalId: string): Promise<MovieDetails> {
    const tmdbId = Number(externalId);

    const [details, videos] = await Promise.all([
      tmdbFetch<TmdbMovieDetails>(`/movie/${tmdbId}`, { language: "en-US" }),
      tmdbFetch<TmdbVideosResponse>(`/movie/${tmdbId}/videos`, {
        language: "en-US",
      }),
    ]);

    const trailer = videos.results.find(
      (video) => video.site === "YouTube" && video.type === "Trailer",
    );

    return {
      id: String(tmdbId),
      title: details.title,
      overview: details.overview,
      posterUrl: posterUrl(details.poster_path),
      trailerYoutubeKey: trailer?.key ?? null,
      provider: "tmdb",
    };
  },
};
