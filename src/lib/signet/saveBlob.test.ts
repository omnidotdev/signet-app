import { describe, expect, it } from "bun:test";

import { attachmentFilename, pdfDownloadName } from "./saveBlob";

describe("attachmentFilename", () => {
  it("reads a quoted file name", () => {
    expect(
      attachmentFilename('attachment; filename="W-9 signed.pdf"', "x.pdf"),
    ).toBe("W-9 signed.pdf");
  });

  it("prefers the encoded name when both are given", () => {
    expect(
      attachmentFilename(
        "attachment; filename=\"a.pdf\"; filename*=UTF-8''Caf%C3%A9.pdf",
        "x.pdf",
      ),
    ).toBe("Café.pdf");
  });

  it("falls back when the header names no file", () => {
    expect(attachmentFilename(null, "x.pdf")).toBe("x.pdf");
    expect(attachmentFilename("attachment", "x.pdf")).toBe("x.pdf");
  });
});

describe("pdfDownloadName", () => {
  it("names the file in kebab case", () => {
    expect(pdfDownloadName("MatterForge partner onboarding")).toBe(
      "matterforge-partner-onboarding.pdf",
    );
    expect(pdfDownloadName("Offer Letter.docx")).toBe("offer-letter.pdf");
    expect(pdfDownloadName("Café / NDA (v2)")).toBe("cafe-nda-v2.pdf");
    expect(pdfDownloadName("")).toBe("document.pdf");
  });
});
