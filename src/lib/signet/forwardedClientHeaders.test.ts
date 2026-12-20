import { describe, expect, test } from "bun:test";

import { forwardedClientHeaders } from "@/lib/signet/forwardedClientHeaders";

describe("forwardedClientHeaders", () => {
  test("forwards one resolved client IP and the user-agent", () => {
    const headers = new Headers({
      "cf-connecting-ip": "198.51.100.1",
      "user-agent": "test-agent",
      "x-forwarded-for": "198.51.100.2, 203.0.113.7",
      "x-real-ip": "198.51.100.3",
    });
    expect(forwardedClientHeaders(headers, {}, undefined)).toEqual({
      "user-agent": "test-agent",
      "x-forwarded-for": "203.0.113.7",
    });
  });

  test("forwards the socket address with TRUSTED_PROXY_HOPS=0", () => {
    const headers = new Headers({ "x-forwarded-for": "198.51.100.2" });
    expect(
      forwardedClientHeaders(headers, { TRUSTED_PROXY_HOPS: "0" }, "192.0.2.5"),
    ).toEqual({ "x-forwarded-for": "192.0.2.5" });
  });

  test("forwards nothing it cannot resolve", () => {
    expect(
      forwardedClientHeaders(
        new Headers({ "x-real-ip": "198.51.100.3" }),
        {},
        undefined,
      ),
    ).toEqual({});
  });
});
