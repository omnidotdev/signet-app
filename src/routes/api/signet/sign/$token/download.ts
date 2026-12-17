import { createFileRoute } from "@tanstack/react-router";

import { signetApiUrl } from "@/lib/signet/config";
import { forwardedClientHeaders } from "@/lib/signet/forwardedClientHeaders";
import { signetFetch } from "@/lib/signet/signetFetch";

/**
 * Proxy the signer's signed-copy download to the Signet API, server-side, so
 * the file is served from the app origin. The sign token is the capability.
 */
export const Route = createFileRoute("/api/signet/sign/$token/download")({
  server: {
    handlers: {
      GET: async ({ params }) =>
        signetFetch(`${signetApiUrl()}/sign/${params.token}/download`),
      // a document with sensitive values: the signer posts the emailed
      // one-time code in the body (never the URL) and receives the PDF
      POST: async ({ request, params }) =>
        signetFetch(`${signetApiUrl()}/api/sign/${params.token}/download`, {
          method: "POST",
          body: request.body,
          headers: {
            "content-type": request.headers.get("content-type") ?? "",
            ...forwardedClientHeaders(request.headers),
          },
          // @ts-expect-error -- duplex is required to stream a request body
          duplex: "half",
        }),
    },
  },
});
