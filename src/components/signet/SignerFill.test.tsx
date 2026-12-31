import { afterEach, describe, expect, spyOn, test } from "bun:test";

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { HttpResponse, http } from "msw";

import { mswServer } from "@/test/setup/mswServer";
import SignerFill from "./SignerFill";

const fill = (over: Record<string, unknown>) => ({
  documentName: "Lease",
  signerName: "Grace",
  alreadySigned: false,
  documentCompleted: false,
  waitingFor: null,
  closed: null,
  message: null,
  expiresAt: null,
  pdfBase64: "",
  fields: [],
  ...over,
});

const serve = (body: Record<string, unknown>) =>
  mswServer.use(
    http.get("*/api/signet/sign/tok", () => HttpResponse.json(fill(body))),
  );

afterEach(cleanup);

describe("SignerFill, a link that can no longer be signed", () => {
  test("an expired request says so instead of showing the document", async () => {
    serve({ closed: "expired" });
    render(<SignerFill token="tok" />);
    expect(await screen.findByText("This request has expired")).toBeTruthy();
    expect(screen.queryByText(/review the document and sign/)).toBeNull();
  });

  test("a canceled request says so", async () => {
    serve({ closed: "voided" });
    render(<SignerFill token="tok" />);
    expect(await screen.findByText("This request was canceled")).toBeTruthy();
  });
});

describe("SignerFill, after signing", () => {
  test("the finished page's buttons share one width", async () => {
    for (const sensitive of [true, false]) {
      serve({ alreadySigned: true, documentCompleted: true, sensitive });
      render(<SignerFill token="tok" />);
      const certificate = await screen.findByRole("button", {
        name: "Certificate of completion",
      });
      const copy = screen.getByRole("button", {
        name: sensitive ? "Email me a code" : "Download signed PDF",
      });
      expect(certificate.className).toContain("w-full");
      expect(copy.className).toContain("w-full");
      cleanup();
    }
  });

  test("waiting on others: no download yet, the final copy comes by email", async () => {
    serve({ alreadySigned: true });
    render(<SignerFill token="tok" />);
    expect(
      await screen.findByText(/emailed the final copy once everyone/),
    ).toBeTruthy();
    expect(screen.queryByText("Download signed PDF")).toBeNull();
  });

  test("once complete: the signed PDF and certificate can be downloaded", async () => {
    serve({ alreadySigned: true, documentCompleted: true });
    render(<SignerFill token="tok" />);
    expect(await screen.findByText("Download signed PDF")).toBeTruthy();
    expect(screen.getByText("Certificate of completion")).toBeTruthy();
  });
});

describe("SignerFill, a document with sensitive fields", () => {
  test("the signed copy is not linked: the signer emails themselves a code", async () => {
    serve({ alreadySigned: true, documentCompleted: true, sensitive: true });
    render(<SignerFill token="tok" />);
    expect(
      await screen.findByRole("button", { name: /Email me a code/ }),
    ).toBeTruthy();
    expect(document.querySelector('a[href$="/download"]') === null).toBe(true);
    // the certificate carries no field values, so it stays a plain link
    expect(screen.getByText("Certificate of completion")).toBeTruthy();
  });

  test("a valid code downloads the PDF from the page, never through a URL", async () => {
    let posted: unknown;
    let requestedUrl = "";
    serve({ alreadySigned: true, documentCompleted: true, sensitive: true });
    mswServer.use(
      http.post("*/api/signet/sign/tok/download/code", () =>
        HttpResponse.json({ ok: true, email: "ad***@example.com" }),
      ),
      http.post("*/api/signet/sign/tok/download", async ({ request }) => {
        requestedUrl = request.url;
        posted = await request.json();
        return new HttpResponse(new Uint8Array([37, 80, 68, 70]), {
          headers: {
            "content-type": "application/pdf",
            "content-disposition": 'attachment; filename="Lease signed.pdf"',
          },
        });
      }),
    );
    const created: Blob[] = [];
    URL.createObjectURL ??= () => "";
    URL.revokeObjectURL ??= () => {};
    const createSpy = spyOn(URL, "createObjectURL").mockImplementation(
      (b: Blob | MediaSource) => {
        created.push(b as Blob);
        return "blob:local";
      },
    );
    const clicks: string[] = [];
    const clickSpy = spyOn(
      HTMLAnchorElement.prototype,
      "click",
    ).mockImplementation(function (this: HTMLAnchorElement) {
      clicks.push(this.download);
    });

    try {
      render(<SignerFill token="tok" />);
      fireEvent.click(
        await screen.findByRole("button", { name: /Email me a code/ }),
      );
      expect(
        await screen.findByText(/emailed a code to ad\*\*\*@example\.com/),
      ).toBeTruthy();

      const form = screen.getByLabelText("Download code").closest("form");
      expect(form?.getAttribute("method")).toBe("post");

      fireEvent.change(screen.getByLabelText("Download code"), {
        target: { value: "123456" },
      });
      fireEvent.click(
        screen.getByRole("button", { name: /Download signed PDF/ }),
      );

      await waitFor(() => expect(clicks).toEqual(["Lease signed.pdf"]));
      expect(posted).toEqual({ code: "123456" });
      expect(requestedUrl).not.toContain("123456");
      expect(created[0]?.size).toBe(4);
      expect(await screen.findByText(/Your download has started/)).toBeTruthy();
    } finally {
      createSpy.mockRestore();
      clickSpy.mockRestore();
    }
  });

  test("a wrong, expired, or exhausted code says what to do", async () => {
    const replies = [
      { status: 401, error: "invalid_code", text: /That code is not right/ },
      { status: 409, error: "expired", text: /That code has expired/ },
      { status: 409, error: "too_many_attempts", text: /Too many attempts/ },
    ];
    for (const reply of replies) {
      serve({ alreadySigned: true, documentCompleted: true, sensitive: true });
      mswServer.use(
        http.post("*/api/signet/sign/tok/download/code", () =>
          HttpResponse.json({ ok: true, email: "ad***@example.com" }),
        ),
        http.post("*/api/signet/sign/tok/download", () =>
          HttpResponse.json({ error: reply.error }, { status: reply.status }),
        ),
      );
      render(<SignerFill token="tok" />);
      fireEvent.click(
        await screen.findByRole("button", { name: /Email me a code/ }),
      );
      fireEvent.change(await screen.findByLabelText("Download code"), {
        target: { value: "000000" },
      });
      fireEvent.click(
        screen.getByRole("button", { name: /Download signed PDF/ }),
      );
      expect(await screen.findByText(reply.text)).toBeTruthy();
      cleanup();
    }
  });

  test("a tax ID the server refuses is flagged inline", async () => {
    serve({ fields: [] });
    mswServer.use(
      http.post("*/api/signet/sign/tok", () =>
        HttpResponse.json(
          { ok: false, error: "invalid_format", fields: ["f-ssn"] },
          { status: 422 },
        ),
      ),
    );
    render(<SignerFill token="tok" />);
    const consent = await screen.findByText(/I agree to sign this document/);
    await act(async () => {
      fireEvent.click(consent);
    });
    fireEvent.click(screen.getByRole("button", { name: "Finish and sign" }));
    expect(
      await screen.findByText(/Check the highlighted tax ID/),
    ).toBeTruthy();
    expect(
      screen.queryByText(/This document has your signature/) === null,
    ).toBe(true);
  });
});
