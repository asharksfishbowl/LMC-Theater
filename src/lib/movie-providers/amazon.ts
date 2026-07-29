import fs from "node:fs";
import path from "node:path";

import { env } from "@/lib/env";
import type {
  MovieDetails,
  MovieProvider,
  MovieSearchResult,
} from "@/lib/movie-providers/types";

type AmazonCatalogEntry = {
  id: string;
  title: string;
  overview?: string;
  releaseDate?: string;
  posterUrl?: string | null;
  trailerYoutubeKey?: string | null;
};

type MddfAvailRecord = {
  Avail?: {
    AvailAsset?: {
      Title?: string;
      Summary?: string;
      ReleaseYear?: string;
      ArtReference?: Array<{ ArtType?: string; Uri?: string }>;
    };
  };
};

function catalogPath() {
  return path.join(env.dataDir, "amazon-catalog.json");
}

function loadLocalCatalog(): AmazonCatalogEntry[] {
  try {
    const raw = fs.readFileSync(catalogPath(), "utf8");
    const parsed = JSON.parse(raw) as AmazonCatalogEntry[];

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function searchLocalCatalog(query: string): MovieSearchResult[] {
  const needle = query.trim().toLowerCase();

  if (needle.length < 2) {
    return [];
  }

  return loadLocalCatalog()
    .filter((entry) => entry.title.toLowerCase().includes(needle))
    .slice(0, 12)
    .map((entry) => ({
      id: entry.id,
      title: entry.title,
      releaseDate: entry.releaseDate,
      posterUrl: entry.posterUrl ?? null,
      overview: entry.overview,
      provider: "amazon" as const,
    }));
}

function parseAvailPayload(
  externalId: string,
  payload: MddfAvailRecord,
): MovieDetails | null {
  const asset = payload.Avail?.AvailAsset;

  if (!asset?.Title) {
    return null;
  }

  const poster =
    asset.ArtReference?.find((art) => art.ArtType === "Poster")?.Uri ??
    asset.ArtReference?.[0]?.Uri ??
    null;

  return {
    id: externalId,
    title: asset.Title,
    overview: asset.Summary ?? "",
    posterUrl: poster,
    trailerYoutubeKey: null,
    provider: "amazon",
  };
}

async function amazonApiFetch(
  resourcePath: string,
  init?: RequestInit,
): Promise<Response> {
  if (!env.amazonPvApiBase) {
    throw new Error(
      "Amazon Prime Video API is not configured (set AMAZON_PV_API_BASE)",
    );
  }

  const url = new URL(resourcePath, env.amazonPvApiBase);

  const headers = new Headers(init?.headers);
  headers.set("Accept", "application/json");

  if (env.amazonPvApiToken) {
    headers.set("Authorization", `Bearer ${env.amazonPvApiToken}`);
  }

  return fetch(url.toString(), { ...init, headers });
}

async function getDetailsFromApi(externalId: string): Promise<MovieDetails> {
  const path = env.amazonPvGetAvailsPath.replace(
    "{id}",
    encodeURIComponent(externalId),
  );

  const response = await amazonApiFetch(path);

  if (!response.ok) {
    throw new Error(
      `Amazon Prime Video API request failed (${response.status})`,
    );
  }

  const payload = (await response.json()) as MddfAvailRecord;
  const details = parseAvailPayload(externalId, payload);

  if (!details) {
    throw new Error("Amazon API response did not include title metadata");
  }

  return details;
}

async function searchFromApi(query: string): Promise<MovieSearchResult[]> {
  const path = env.amazonPvSearchPath;
  const url = new URL(path, env.amazonPvApiBase);
  url.searchParams.set("q", query.trim());

  const response = await amazonApiFetch(url.pathname + url.search);

  if (!response.ok) {
    throw new Error(
      `Amazon Prime Video search failed (${response.status})`,
    );
  }

  const data = (await response.json()) as { results?: AmazonCatalogEntry[] };

  return (data.results ?? []).slice(0, 12).map((entry) => ({
    id: entry.id,
    title: entry.title,
    releaseDate: entry.releaseDate,
    posterUrl: entry.posterUrl ?? null,
    overview: entry.overview,
    provider: "amazon",
  }));
}

export const amazonProvider: MovieProvider = {
  id: "amazon",
  label: "Prime Video",
  isConfigured: () =>
    Boolean(env.amazonPvApiBase) || fs.existsSync(catalogPath()),
  async search(query: string): Promise<MovieSearchResult[]> {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      return [];
    }

    if (env.amazonPvApiBase) {
      try {
        return await searchFromApi(trimmed);
      } catch {
        // Fall through to local catalog when API search is unavailable.
      }
    }

    const local = searchLocalCatalog(trimmed);

    if (local.length > 0) {
      return local;
    }

    if (!env.amazonPvApiBase) {
      return [
        {
          id: `lookup:${trimmed}`,
          title: `Look up “${trimmed}” by content ID`,
          overview:
            "Configure AMAZON_PV_API_BASE for Video Central APIs, or add titles to data/amazon-catalog.json.",
          posterUrl: null,
          provider: "amazon",
        },
      ];
    }

    return local;
  },
  async getDetails(externalId: string): Promise<MovieDetails> {
    const local = loadLocalCatalog().find((entry) => entry.id === externalId);

    if (local) {
      return {
        id: local.id,
        title: local.title,
        overview: local.overview ?? "",
        posterUrl: local.posterUrl ?? null,
        trailerYoutubeKey: local.trailerYoutubeKey ?? null,
        provider: "amazon",
      };
    }

    if (env.amazonPvApiBase) {
      return getDetailsFromApi(externalId);
    }

    throw new Error(
      "Amazon Prime Video API is not configured and title was not found in data/amazon-catalog.json",
    );
  },
};
