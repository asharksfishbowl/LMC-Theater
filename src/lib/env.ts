function parseIntEnv(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function getDatabasePath(): string {
  const url = process.env.DATABASE_URL ?? "file:./data/lmc.db";
  return url.startsWith("file:") ? url.slice("file:".length) : url;
}

export const env = {
  databasePath: getDatabasePath(),
  baseUrl: process.env.BASE_URL ?? "http://localhost:8080",
  adminPin: process.env.ADMIN_PIN ?? "1234",
  defaultViewerCount: parseIntEnv(process.env.DEFAULT_VIEWER_COUNT, 5),
  tmdbApiKey: process.env.TMDB_API_KEY ?? "",
  dataDir: process.env.DATA_DIR ?? "./data",
  amazonPvApiBase: process.env.AMAZON_PV_API_BASE ?? "",
  amazonPvApiToken: process.env.AMAZON_PV_API_TOKEN ?? "",
  amazonPvGetAvailsPath:
    process.env.AMAZON_PV_GET_AVAILS_PATH ?? "/GetAvailsFullExtract/{id}",
  amazonPvSearchPath:
    process.env.AMAZON_PV_SEARCH_PATH ?? "/catalog/search",
};
