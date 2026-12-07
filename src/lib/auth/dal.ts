import "server-only";
import { redirect } from "next/navigation";
import { readSession } from "./session";

/**
 * The real authorization check. Call it at the top of every admin page and
 * every server action: the proxy's cookie check is only an optimistic redirect.
 */
export async function requireAdmin(): Promise<void> {
  const session = await readSession();
  if (!session.admin) redirect("/login");
}
