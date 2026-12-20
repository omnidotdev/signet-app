import { resolveClientIp } from "@/lib/auth/clientIp";

/**
 * Forward the signer's network identity (origin IP and browser user-agent) to
 * the Signet API so it can record them in the tamper-evident audit trail. The
 * app is a reverse proxy, so without this the API would only ever see the app
 * server's address.
 *
 * The client IP is resolved here (see `resolveClientIp`: a provider header
 * such as `cf-connecting-ip` only when trusted, else the right-most
 * `x-forwarded-for` entry) and sent as the single `x-forwarded-for` entry the
 * API reads. Client-written headers such as `x-real-ip` are never passed on.
 * Returns only the headers that exist, so nothing is fabricated.
 */
export const forwardedClientHeaders = (
  headers: Headers,
  env: Record<string, string | undefined> = process.env,
): Record<string, string> => {
  const out: Record<string, string> = {};
  const clientIp = resolveClientIp(headers, env);
  if (clientIp) out["x-forwarded-for"] = clientIp;
  const userAgent = headers.get("user-agent");
  if (userAgent) out["user-agent"] = userAgent;
  return out;
};
