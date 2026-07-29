import { randomUUID } from "node:crypto";

import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const VOTER_COOKIE = "lmc_voter";

export async function getVoterId(): Promise<string | undefined> {
  const jar = await cookies();
  return jar.get(VOTER_COOKIE)?.value;
}

export function setVoterCookie(response: NextResponse, voterId: string): void {
  response.cookies.set(VOTER_COOKIE, voterId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function ensureVoterId(): Promise<string> {
  const existing = await getVoterId();
  return existing ?? randomUUID();
}
