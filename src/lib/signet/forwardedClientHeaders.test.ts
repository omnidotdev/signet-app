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
    expect(forwardedClientHeaders(headers, {})).toEqual({
      "user-agent": "test-agent",
      "x-forwarded-for": "203.0.113.7",
    });
  });

  test("forwards nothing it cannot resolve", () => {
    expect(
      forwardedClientHeaders(new Headers({ "x-real-ip": "198.51.100.3" }), {}),
    ).toEqual({});
  });
});
