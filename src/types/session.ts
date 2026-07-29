import type { MovieProviderId } from "@/lib/movie-providers/types";

export type SessionMovie = {
  id: string;
  sessionId: string;
  provider: MovieProviderId;
  externalId: string;
  title: string;
  posterPath: string | null;
  overview: string | null;
  trailerYoutubeKey: string | null;
  sortOrder: number;
};

export type Session = {
  id: string;
  title: string;
  status: "draft" | "open" | "closed" | "scheduled";
  viewerCount: number;
  votingOpensAt: string | null;
  votingClosesAt: string | null;
  createdAt: string;
  movies: SessionMovie[];
};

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

export type MovieSearchResult = {
  id: string;
  title: string;
  releaseDate?: string;
  posterUrl: string | null;
  overview?: string;
  provider: MovieProviderId;
};

export type MovieProviderInfo = {
  id: MovieProviderId;
  label: string;
  configured: boolean;
};
