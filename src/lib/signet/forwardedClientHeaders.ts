import { getRequestIP } from "@tanstack/react-start/server";

import { resolveClientIp } from "@/lib/auth/clientIp";

/** The current request's socket address, or undefined outside a request */
const currentSocketIp = (): string | undefined => {
  try {
    return getRequestIP();
  } catch {
    return undefined;
  }
};

/**
 * Forward the signer's network identity (origin IP and browser user-agent) to
 * the Signet API so it can record them in the tamper-evident audit trail. The
 * app is a reverse proxy, so without this the API would only ever see the app
 * server's address.
 *
 * The client IP is resolved here (see `resolveClientIp`: a provider header
 * such as `cf-connecting-ip` only when trusted, else the `x-forwarded-for`
 * entry at TRUSTED_PROXY_HOPS, else the socket address) and sent as the
 * single `x-forwarded-for` entry the
 * API reads. Client-written headers such as `x-real-ip` are never passed on.
 * Returns only the headers that exist, so nothing is fabricated.
 */
export const forwardedClientHeaders = (
  headers: Headers,
  env: Record<string, string | undefined> = process.env,
  socketIp: string | null | undefined = currentSocketIp(),
): Record<string, string> => {
  const out: Record<string, string> = {};
  const clientIp = resolveClientIp(headers, env, socketIp);
  if (clientIp) out["x-forwarded-for"] = clientIp;
  const userAgent = headers.get("user-agent");
  if (userAgent) out["user-agent"] = userAgent;
  return out;
};
