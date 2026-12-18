import { describe, expect, test } from "bun:test";

import { Route } from "@/routes/_auth/@{$workspaceSlug}";

/**
 * Addresses are lowercase: `/@Acme` moves permanently (301) to `/@acme`,
 * keeping the query string, the fragment, and every other segment as sent
 */

type RedirectOptions = { href?: string; statusCode?: number };

/** Where the workspace route's `beforeLoad` sent `href`, or undefined */
const redirectFor = async (
  href: string,
): Promise<RedirectOptions | undefined> => {
  const beforeLoad = Route.options.beforeLoad as unknown as (ctx: {
    location: { href: string };
    params: { workspaceSlug: string };
  }) => unknown;

  try {
    await beforeLoad({
      location: { href },
      params: { workspaceSlug: href.split(/[/?#]/)[1]?.slice(1) ?? "" },
    });
    return undefined;
  } catch (error) {
    return (error as { options: RedirectOptions }).options;
  }
};

describe("workspace handle route", () => {
  test("moves a handle with capitals to its lowercase form", async () => {
    expect(await redirectFor("/@Acme?tab=Members#Top")).toEqual(
      expect.objectContaining({
        href: "/@acme?tab=Members#Top",
        statusCode: 301,
      }),
    );
  });

  test("lowercases only the handle segment", async () => {
    expect(await redirectFor("/@ACME/Roadmap/~/settings")).toEqual(
      expect.objectContaining({
        href: "/@acme/Roadmap/~/settings",
        statusCode: 301,
      }),
    );
  });

  test("leaves a lowercase handle alone", async () => {
    expect(await redirectFor("/@acme")).toBeUndefined();
    expect(await redirectFor("/@acme/Roadmap?ref=Newsletter")).toBeUndefined();
  });
});
