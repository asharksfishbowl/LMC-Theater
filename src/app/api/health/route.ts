import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db, ensureMigrations } from "@/lib/db";
import { env } from "@/lib/env";

export async function GET() {
  try {
    ensureMigrations();
    db.get(sql`SELECT 1 AS ok`);

    return NextResponse.json({
      status: "ok",
      db: "connected",
      baseUrl: env.baseUrl,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";

    return NextResponse.json(
      {
        status: "error",
        db: "disconnected",
        message,
      },
      { status: 503 },
    );
  }
}
