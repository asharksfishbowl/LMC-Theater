import { amazonProvider } from "@/lib/movie-providers/amazon";
import { manualProvider } from "@/lib/movie-providers/manual";
import { tmdbProvider } from "@/lib/movie-providers/tmdb";
import type {
  MovieProvider,
  MovieProviderId,
} from "@/lib/movie-providers/types";

const providers: Record<MovieProviderId, MovieProvider> = {
  manual: manualProvider,
  amazon: amazonProvider,
  tmdb: tmdbProvider,
};

export function getProvider(id: string): MovieProvider | null {
  if (id in providers) {
    return providers[id as MovieProviderId];
  }

  return null;
}

export function listProviders() {
  return Object.values(providers).map((provider) => ({
    id: provider.id,
    label: provider.label,
    configured: provider.isConfigured(),
  }));
}

export function parseProviderId(
  value: string | null | undefined,
): MovieProviderId | null {
  if (value && value in providers) {
    return value as MovieProviderId;
  }

  return null;
}

export { amazonProvider, manualProvider, tmdbProvider };
export type {
  ManualMovieInput,
  MovieDetails,
  MovieProviderId,
  MovieSearchResult,
} from "@/lib/movie-providers/types";
