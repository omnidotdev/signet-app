import { createFileRoute } from "@tanstack/react-router";

import { signetApiUrl } from "@/lib/signet/config";
import { forwardedClientHeaders } from "@/lib/signet/forwardedClientHeaders";
import { ownerHeaders } from "@/lib/signet/ownerHeaders";
import { signetFetch } from "@/lib/signet/signetFetch";

/**
 * Proxy revealing one sensitive field's value to the Signet API, server-side,
 * forwarding the signed-in owner so the API reveals it only to a member of the
 * document's workspace and records the reveal in the document's history. The
 * response is never cached anywhere along the way.
 */
export const Route = createFileRoute(
  "/api/signet/documents/$id/fields/$fieldId/reveal",
)({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const res = await signetFetch(
          `${signetApiUrl()}/api/documents/${params.id}/fields/${params.fieldId}/reveal`,
          {
            method: "POST",
            headers: {
              ...(await ownerHeaders(request.headers)),
              ...forwardedClientHeaders(request.headers),
            },
          },
        );
        res.headers.set("cache-control", "no-store");
        return res;
      },
    },
  },
});
