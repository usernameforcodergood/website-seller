"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifyPassword } from "@/lib/auth/password";
import { RateLimiter } from "@/lib/auth/rate-limit";
import { createSession, destroySession } from "@/lib/auth/session";
import { env } from "@/lib/env";

// 5 attempts per 15 minutes per client IP.
const limiter = new RateLimiter(5, 15 * 60 * 1000);

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (!limiter.take(ip)) return { error: "Too many attempts. Wait 15 minutes and try again." };

  const password = formData.get("password");
  if (typeof password !== "string" || password.length === 0) return { error: "Enter the password." };
  if (!(await verifyPassword(password, env().ADMIN_PASSWORD_HASH))) return { error: "Wrong password." };

  await createSession();
  redirect("/admin");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/login");
}
