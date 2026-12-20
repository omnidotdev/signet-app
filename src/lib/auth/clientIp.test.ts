import { describe, expect, test } from "bun:test";

import { betterAuthIpAddress, resolveClientIp } from "@/lib/auth/clientIp";

describe("betterAuthIpAddress", () => {
  test("trusts no provider header off Kubernetes by default", () => {
    expect(betterAuthIpAddress({})).toEqual({
      ipAddressHeaders: ["x-forwarded-for"],
    });
  });

  test("trusts cf-connecting-ip on Kubernetes by default", () => {
    expect(
      betterAuthIpAddress({ KUBERNETES_SERVICE_HOST: "10.96.0.1" }),
    ).toEqual({ ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] });
  });

  test("uses the configured headers in order", () => {
    expect(
      betterAuthIpAddress({
        TRUSTED_PROXY_HEADERS: " CF-Connecting-IP , x-real-ip",
      }),
    ).toEqual({
      ipAddressHeaders: ["cf-connecting-ip", "x-real-ip", "x-forwarded-for"],
    });
  });

  test("none or empty turns provider headers off, even on Kubernetes", () => {
    for (const value of ["none", ""]) {
      expect(
        betterAuthIpAddress({
          KUBERNETES_SERVICE_HOST: "10.96.0.1",
          TRUSTED_PROXY_HEADERS: value,
        }),
      ).toEqual({ ipAddressHeaders: ["x-forwarded-for"] });
    }
  });

  test("passes trusted proxies through for a multi-hop chain", () => {
    expect(
      betterAuthIpAddress({ TRUSTED_PROXIES: "10.0.0.0/8, 192.0.2.10" }),
    ).toEqual({
      ipAddressHeaders: ["x-forwarded-for"],
      trustedProxies: ["10.0.0.0/8", "192.0.2.10"],
    });
  });
});

describe("resolveClientIp", () => {
  const headers = (values: Record<string, string>) => new Headers(values);

  test("ignores a client-sent cf-connecting-ip off Kubernetes", () => {
    expect(
      resolveClientIp(
        headers({
          "cf-connecting-ip": "198.51.100.1",
          "x-forwarded-for": "203.0.113.7",
        }),
        {},
      ),
    ).toBe("203.0.113.7");
  });

  test("reads cf-connecting-ip on Kubernetes by default", () => {
    expect(
      resolveClientIp(
        headers({
          "cf-connecting-ip": "203.0.113.8",
          "x-forwarded-for": "198.51.100.2",
        }),
        { KUBERNETES_SERVICE_HOST: "10.96.0.1" },
      ),
    ).toBe("203.0.113.8");
  });

  test("reads the right-most x-forwarded-for entry at the hop count", () => {
    const forwarded = headers({
      "x-forwarded-for": "198.51.100.3, 203.0.113.9, 10.0.0.2",
    });
    expect(resolveClientIp(forwarded, {})).toBe("10.0.0.2");
    expect(resolveClientIp(forwarded, { TRUSTED_PROXY_HOPS: "2" })).toBe(
      "203.0.113.9",
    );
    expect(resolveClientIp(forwarded, { TRUSTED_PROXY_HOPS: "0" })).toBe(
      undefined,
    );
  });

  test("is undefined when nothing names the client", () => {
    expect(resolveClientIp(headers({ "x-real-ip": "198.51.100.4" }), {})).toBe(
      undefined,
    );
  });
});
