import { createFileRoute } from "@tanstack/react-router";

import { signetApiUrl } from "@/lib/signet/config";
import { signetFetch } from "@/lib/signet/signetFetch";

/**
 * Proxy the stateless quick-sign to the Signet API, server-side, so the browser
 * never needs cross-origin access. Quick-sign streams the signed PDF straight
 * back and persists nothing, so it carries no owner identity.
 */
export const Route = createFileRoute("/api/signet/sign")({
  server: {
    handlers: {
      POST: async ({ request }) =>
        signetFetch(`${signetApiUrl()}/api/sign`, {
          method: "POST",
          body: request.body,
          headers: {
            "content-type": request.headers.get("content-type") ?? "",
          },
          // @ts-expect-error -- duplex is required to stream a request body
          duplex: "half",
        }),
    },
  },
});
