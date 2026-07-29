import type {
  ManualMovieInput,
  MovieDetails,
  MovieProvider,
  MovieSearchResult,
} from "@/lib/movie-providers/types";

export function manualExternalId(input: ManualMovieInput): string {
  const slug = input.title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `manual:${slug}:${Date.now()}`;
}

export function detailsFromManualInput(
  externalId: string,
  input: ManualMovieInput,
): MovieDetails {
  return {
    id: externalId,
    title: input.title.trim(),
    overview: input.overview?.trim() ?? "",
    posterUrl: input.posterUrl?.trim() || null,
    trailerYoutubeKey: input.trailerYoutubeKey?.trim() || null,
    provider: "manual",
  };
}

export const manualProvider: MovieProvider = {
  id: "manual",
  label: "Manual entry",
  isConfigured: () => true,
  async search(query: string): Promise<MovieSearchResult[]> {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      return [];
    }

    return [
      {
        id: `preview:${trimmed}`,
        title: trimmed,
        overview: "Add this title using the manual form below.",
        posterUrl: null,
        provider: "manual",
      },
    ];
  },
  async getDetails(externalId: string): Promise<MovieDetails> {
    throw new Error(
      `Manual movies must be added with full details (got lookup for ${externalId})`,
    );
  },
};
