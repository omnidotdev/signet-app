import { afterEach, describe, expect, test } from "bun:test";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { HttpResponse, http } from "msw";

import { mswServer } from "@/test/setup/mswServer";
import SensitiveFieldsSection from "./SensitiveFieldsSection";

afterEach(cleanup);

const fields = [
  { id: "f-ssn", format: "ssn" as const, signer: "Ada", masked: "***-**-6789" },
  { id: "f-ein", format: "ein" as const, signer: "Ada", masked: null },
];

const renderSection = (revealMs?: number) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <SensitiveFieldsSection
        documentId="d1"
        fields={fields}
        revealMs={revealMs}
      />
    </QueryClientProvider>,
  );
  return client;
};

describe("SensitiveFieldsSection", () => {
  test("lists each field masked, with its format and signer", () => {
    renderSection();
    expect(screen.getByText("SSN")).toBeTruthy();
    expect(screen.getByText("EIN")).toBeTruthy();
    expect(screen.getByText("***-**-6789")).toBeTruthy();
    expect(screen.getByText("Not filled yet")).toBeTruthy();
    expect(screen.getAllByText("Ada")).toHaveLength(2);
    // an unfilled field has nothing to reveal
    expect(screen.getAllByRole("button", { name: /Reveal/ })).toHaveLength(1);
  });

  test("a reveal is confirmed first, then shows the value without caching it", async () => {
    let calls = 0;
    mswServer.use(
      http.post("*/api/signet/documents/d1/fields/f-ssn/reveal", () => {
        calls++;
        return HttpResponse.json(
          { ok: true, value: "123-45-6789" },
          { headers: { "cache-control": "no-store" } },
        );
      }),
    );
    const client = renderSection();

    fireEvent.click(screen.getByRole("button", { name: "Reveal SSN for Ada" }));
    expect(await screen.findByText("Reveal this value?")).toBeTruthy();
    expect(
      screen.getByText("Each reveal is recorded in the document's history."),
    ).toBeTruthy();
    expect(calls).toBe(0);

    fireEvent.click(screen.getByRole("button", { name: "Reveal" }));
    expect(await screen.findByText("123-45-6789")).toBeTruthy();
    expect(calls).toBe(1);

    // the value lives only in component state, not in any query cache
    const cached = JSON.stringify([
      ...client
        .getQueryCache()
        .getAll()
        .map((q) => q.state.data),
      ...client
        .getMutationCache()
        .getAll()
        .map((m) => m.state.data),
    ]);
    expect(cached).not.toContain("123-45-6789");

    fireEvent.click(screen.getByRole("button", { name: /Hide/ }));
    expect(screen.queryByText("123-45-6789") === null).toBe(true);
    expect(screen.getByText("***-**-6789")).toBeTruthy();
  });

  test("a revealed value hides itself again", async () => {
    mswServer.use(
      http.post("*/api/signet/documents/d1/fields/f-ssn/reveal", () =>
        HttpResponse.json({ ok: true, value: "123-45-6789" }),
      ),
    );
    renderSection(50);
    fireEvent.click(screen.getByRole("button", { name: "Reveal SSN for Ada" }));
    fireEvent.click(await screen.findByRole("button", { name: "Reveal" }));
    expect(await screen.findByText("123-45-6789")).toBeTruthy();
    await waitFor(() =>
      expect(screen.queryByText("123-45-6789") === null).toBe(true),
    );
  });

  test("a refused reveal shows nothing", async () => {
    let calls = 0;
    mswServer.use(
      http.post("*/api/signet/documents/d1/fields/f-ssn/reveal", () => {
        calls++;
        return HttpResponse.json(
          { error: "interactive_session_required" },
          { status: 403 },
        );
      }),
    );
    renderSection();
    fireEvent.click(screen.getByRole("button", { name: "Reveal SSN for Ada" }));
    fireEvent.click(await screen.findByRole("button", { name: "Reveal" }));
    await waitFor(() => expect(calls).toBe(1));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.getByText("***-**-6789")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Hide/ }) === null).toBe(true);
  });
});
