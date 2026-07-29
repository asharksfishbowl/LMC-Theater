export const MOVIE_PROVIDERS = ["manual", "amazon", "tmdb"] as const;

export type MovieProviderId = (typeof MOVIE_PROVIDERS)[number];

export type MovieSearchResult = {
  id: string;
  title: string;
  releaseDate?: string;
  posterUrl: string | null;
  overview?: string;
  provider: MovieProviderId;
};

export type MovieDetails = {
  id: string;
  title: string;
  overview: string;
  posterUrl: string | null;
  trailerYoutubeKey: string | null;
  provider: MovieProviderId;
};

export type ManualMovieInput = {
  title: string;
  overview?: string;
  posterUrl?: string;
  trailerYoutubeKey?: string;
};

export type MovieProvider = {
  id: MovieProviderId;
  label: string;
  isConfigured: () => boolean;
  search: (query: string) => Promise<MovieSearchResult[]>;
  getDetails: (externalId: string) => Promise<MovieDetails>;
};
