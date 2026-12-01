import { afterEach, describe, expect, mock, test } from "bun:test";

import { signetFetch } from "./signetFetch";

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe("signetFetch", () => {
  test("returns a copy of the upstream answer whose headers a renewed sign-in can still set", async () => {
    const upstream = new Response(JSON.stringify({ error: "not found" }), {
      status: 404,
      statusText: "Not Found",
      headers: { "content-type": "application/json" },
    });
    globalThis.fetch = mock(async () => upstream) as unknown as typeof fetch;

    const response = await signetFetch("https://signet.test/api/documents");

    // a real fetch response's headers are immutable, so it must not be reused
    expect(response).not.toBe(upstream);
    expect(response.status).toBe(404);
    expect(response.statusText).toBe("Not Found");
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(() =>
      response.headers.append("set-cookie", "session=renewed"),
    ).not.toThrow();
    expect(await response.json()).toEqual({ error: "not found" });
  });

  test("drops the upstream encoding and length, which no longer describe the decoded body", async () => {
    globalThis.fetch = mock(
      async () =>
        new Response("{}", {
          headers: {
            "content-type": "application/json",
            "content-encoding": "gzip",
            "content-length": "20",
          },
        }),
    ) as unknown as typeof fetch;

    const response = await signetFetch("https://signet.test/api/documents");

    expect(response.headers.get("content-encoding")).toBeNull();
    expect(response.headers.get("content-length")).toBeNull();
    expect(response.headers.get("content-type")).toBe("application/json");
  });

  test("passes the request through unchanged", async () => {
    const seen: [string, RequestInit | undefined][] = [];
    globalThis.fetch = mock(async (input: string, init?: RequestInit) => {
      seen.push([input, init]);
      return new Response(null, { status: 204 });
    }) as unknown as typeof fetch;

    const init = { method: "DELETE", headers: { "x-owner": "u1" } };
    const response = await signetFetch("https://signet.test/api/keys/k1", init);

    expect(response.status).toBe(204);
    expect(seen).toEqual([["https://signet.test/api/keys/k1", init]]);
  });
});
