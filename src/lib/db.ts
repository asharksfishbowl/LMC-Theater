import fs from "node:fs";
import path from "node:path";

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

import * as schema from "@/db/schema";
import { env } from "@/lib/env";

const globalForDb = globalThis as typeof globalThis & {
  sqlite?: Database.Database;
  migrated?: boolean;
};

function createDatabase() {
  const dbPath = env.databasePath;
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  return sqlite;
}

function getSqlite() {
  if (!globalForDb.sqlite) {
    globalForDb.sqlite = createDatabase();
  }

  return globalForDb.sqlite;
}

export const db = drizzle(getSqlite(), { schema });

export function ensureMigrations() {
  if (globalForDb.migrated) {
    return;
  }

  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  globalForDb.migrated = true;
}
