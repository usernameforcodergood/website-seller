import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { sealData, unsealData } from "iron-session";
import { env } from "@/lib/env";

export const SESSION_COOKIE = "ws_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

type SessionData = { admin?: true; issuedAt?: number };

export async function readSession(): Promise<SessionData> {
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!raw) return {};
  // Unsealing checks expiry against the clock, so it must run at request time.
  await io();
  try {
    return await unsealData<SessionData>(raw, { password: env().SESSION_SECRET, ttl: MAX_AGE_SECONDS });
  } catch {
    return {};
  }
}

export async function createSession(): Promise<void> {
  const sealed = await sealData({ admin: true, issuedAt: Date.now() } satisfies SessionData, {
    password: env().SESSION_SECRET,
    ttl: MAX_AGE_SECONDS,
  });
  (await cookies()).set(SESSION_COOKIE, sealed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
