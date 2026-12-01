/**
 * Fetch from the Signet API for a proxy route and hand back a copy of the
 * response whose headers can still change. A fetch response's headers are
 * immutable, so when the request also renewed the person's sign-in, TanStack
 * Start could not add the renewed session cookie to it: the request failed and
 * the renewed refresh token never reached the browser, which signed the person
 * out on the next renewal
 */
export const signetFetch = async (
  input: string,
  init?: RequestInit,
): Promise<Response> => {
  const response = await fetch(input, init);

  // fetch hands back a decoded body, so the upstream encoding and length no
  // longer describe it
  const headers = new Headers(response.headers);
  headers.delete("content-encoding");
  headers.delete("content-length");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};
