/**
 * Which request headers the app believes for the client IP.
 *
 * Any client can send a header such as `cf-connecting-ip` or `x-real-ip`, so
 * one is believed only when a proxy in front of the app always overwrites it.
 * `TRUSTED_PROXY_HEADERS` names those headers (comma-separated, or `none`).
 * Unset, `cf-connecting-ip` is trusted on Kubernetes, where hosted Omni runs
 * and the Fractal edge sets it to the client address it derived, and nothing
 * is trusted elsewhere (a self-hosted install behind its own reverse proxy),
 * so the client IP comes from `x-forwarded-for`
 */

type Env = Record<string, string | undefined>;

/** Split a comma-separated env value into trimmed, non-empty entries */
const parseList = (value: string | undefined): string[] =>
  (value ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

/**
 * Headers trusted to carry the client IP, in order. Unset falls back to
 * `cf-connecting-ip` on Kubernetes (`KUBERNETES_SERVICE_HOST` is set in every
 * pod) and to none elsewhere. `none` turns them off
 */
const trustedProxyHeaders = (env: Env): string[] => {
  if (env.TRUSTED_PROXY_HEADERS === undefined)
    return env.KUBERNETES_SERVICE_HOST ? ["cf-connecting-ip"] : [];

  return parseList(env.TRUSTED_PROXY_HEADERS)
    .map((header) => header.toLowerCase())
    .filter((header) => header !== "none");
};

/**
 * Better Auth's `advanced.ipAddress` options: the trusted headers, then
 * `x-forwarded-for`. Better Auth reads a forwarded chain only when it holds
 * one address (a reverse proxy such as Caddy replaces a client-sent one), or
 * walks it from the right past `TRUSTED_PROXIES` (comma-separated proxy IPs or
 * CIDRs) when that is set
 * @param env - Environment to read, `process.env` by default
 */
export const betterAuthIpAddress = (env: Env = process.env) => {
  const trustedProxies = parseList(env.TRUSTED_PROXIES);

  return {
    ipAddressHeaders: [
      ...new Set([...trustedProxyHeaders(env), "x-forwarded-for"]),
    ],
    ...(trustedProxies.length > 0 && { trustedProxies }),
  };
};

/** A headers-like object with a case-insensitive `get` */
interface HeadersLike {
  get(name: string): string | null | undefined;
}

/**
 * Proxies in front of the app that each append to `x-forwarded-for`, from
 * `TRUSTED_PROXY_HOPS` (default one, the reverse proxy)
 */
const trustedProxyHops = (env: Env): number => {
  const hops = Number(env.TRUSTED_PROXY_HOPS ?? 1);

  return Number.isInteger(hops) && hops >= 0 ? hops : 1;
};

/**
 * The client IP of a request: the first trusted header that holds one, else
 * the `x-forwarded-for` entry `TRUSTED_PROXY_HOPS` positions from the right.
 * Entries further left were written by the client and are never read.
 * Undefined when neither names the client
 * @param headers - The request's headers
 * @param env - Environment to read, `process.env` by default
 */
export const resolveClientIp = (
  headers: HeadersLike,
  env: Env = process.env,
): string | undefined => {
  for (const name of trustedProxyHeaders(env)) {
    const value = headers.get(name)?.trim();
    if (value) return value;
  }

  const hops = trustedProxyHops(env);
  if (hops === 0) return undefined;
  const entries = parseList(headers.get("x-forwarded-for") ?? undefined);

  return entries[Math.max(0, entries.length - hops)];
};
