import { createFileRoute } from "@tanstack/react-router";

import { signetApiUrl } from "@/lib/signet/config";
import { forwardedClientHeaders } from "@/lib/signet/forwardedClientHeaders";
import { signetFetch } from "@/lib/signet/signetFetch";

/**
 * Proxy a signer's request for a one-time download code to the Signet API,
 * which emails it to them. The sign token is the capability, so no owner
 * identity is forwarded.
 */
export const Route = createFileRoute("/api/signet/sign/$token/download/code")({
  server: {
    handlers: {
      POST: async ({ request, params }) =>
        signetFetch(
          `${signetApiUrl()}/api/sign/${params.token}/download/code`,
          {
            method: "POST",
            headers: forwardedClientHeaders(request.headers),
          },
        ),
    },
  },
});
