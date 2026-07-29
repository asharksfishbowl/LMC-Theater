import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/api-utils";
import { listProviders } from "@/lib/movie-providers";

export async function GET() {
  const unauthorized = await requireAdmin();

  if (unauthorized) {
    return unauthorized;
  }

  return NextResponse.json({ providers: listProviders() });
}
