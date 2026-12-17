import { afterEach, describe, expect, test } from "bun:test";

import { cleanup, fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";

import renderWithRouter from "@/test/renderWithRouter";
import { mswServer } from "@/test/setup/mswServer";
import FieldEditor from "./FieldEditor";

afterEach(cleanup);

const textField = (over: Record<string, unknown>) => ({
  id: "f",
  signerId: "s1",
  type: "text",
  page: 1,
  x: 10,
  y: 10,
  width: 170,
  height: 32,
  required: true,
  ...over,
});

describe("FieldEditor", () => {
  test("saving keeps each text field's sensitive flag, format, and either/or group", async () => {
    const fields = [
      textField({
        id: "ssn",
        sensitive: true,
        format: "ssn",
        groupId: "tin",
      }),
      textField({
        id: "ein",
        sensitive: true,
        format: "ein",
        groupId: "tin",
      }),
      textField({ id: "name", sensitive: false, format: null }),
    ];
    let saved: Record<string, unknown>[] | undefined;
    mswServer.use(
      http.get("*/api/signet/documents/d1/editor", () =>
        HttpResponse.json({
          id: "d1",
          name: "W-9",
          status: "draft",
          pdfBase64: "",
          signers: [
            {
              id: "s1",
              name: "Payee",
              email: null,
              color: null,
              status: "pending",
              orderIndex: 0,
            },
          ],
          fields,
        }),
      ),
      http.put("*/api/signet/documents/d1/fields", async ({ request }) => {
        const body = (await request.json()) as { fields: string };
        saved = JSON.parse(body.fields);
        return HttpResponse.json({ ok: true });
      }),
    );

    await renderWithRouter(<FieldEditor token="d1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Save" }));
    await new Promise((r) => setTimeout(r, 50));

    expect(saved).toEqual(fields);
  });
});
