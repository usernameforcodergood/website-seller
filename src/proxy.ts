import { NextResponse, type NextRequest } from "next/server";

// Must match SESSION_COOKIE in src/lib/auth/session.ts (proxy can't import server-only modules).
const SESSION_COOKIE = "ws_session";

/** Optimistic check only: bounce visitors with no session cookie away from /admin. */
export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    const url = new URL("/login", request.url);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
