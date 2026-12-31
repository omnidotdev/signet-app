import { Button } from "@omnidotdev/thornberry/button";
import { Download, Mail } from "lucide-react";
import { useState } from "react";

import {
  attachmentFilename,
  pdfDownloadName,
  saveBlob,
} from "@/lib/signet/saveBlob";

/** A signer-facing message for a failed download-code step */
const downloadError = (error?: string): string => {
  switch (error) {
    case "invalid_code":
      return "That code is not right. Check it and try again.";
    case "expired":
      return "That code has expired. Email yourself a new one.";
    case "too_many_attempts":
      return "Too many attempts. Email yourself a new code.";
    case "no_code":
      return "Email yourself a code first.";
    case "not_available":
      return "The signed copy is not available to download.";
    default:
      return "Something went wrong. Please try again.";
  }
};

/**
 * Download the signed copy of a document that holds sensitive values. The copy
 * is never linked directly: the signer asks for a one-time code by email, then
 * posts it (in the request body, never the URL) and receives the PDF, which is
 * saved from the page.
 */
const SensitiveDownload = ({
  base,
  documentName,
}: {
  /** the signer endpoint base, `/api/signet/sign/<token>` */
  base: string;
  documentName: string;
}) => {
  const [step, setStep] = useState<"start" | "code">("start");
  const [email, setEmail] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const requestCode = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`${base}/download/code`, { method: "POST" });
      const body = (await res.json().catch(() => ({}))) as {
        email?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(downloadError(body.error));
        return;
      }
      setEmail(body.email ?? null);
      setCode("");
      setStep("code");
    } catch {
      setError(downloadError());
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = code.trim();
    if (!value || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${base}/download`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: value }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(downloadError(body.error));
        return;
      }
      const blob = await res.blob();
      saveBlob(
        blob,
        attachmentFilename(
          res.headers.get("content-disposition"),
          pdfDownloadName(documentName),
        ),
      );
      // each code works once, so a second download starts over
      setCode("");
      setStep("start");
      setNotice(
        "Your download has started. To download it again, email yourself a new code.",
      );
    } catch {
      setError(downloadError());
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-3">
      {step === "start" ? (
        <>
          <p className="text-muted-foreground text-sm">
            This document holds sensitive information, so the signed copy
            downloads with a one-time code.
          </p>
          <Button
            className="w-full gap-2"
            disabled={busy}
            onClick={requestCode}
          >
            <Mail className="size-4" />
            {busy ? "Sending..." : "Email me a code"}
          </Button>
        </>
      ) : (
        <form method="post" onSubmit={submitCode} className="w-full">
          <p className="text-muted-foreground text-sm">
            {email
              ? `We emailed a code to ${email}. Enter it to download the signed copy.`
              : "We emailed you a code. Enter it to download the signed copy."}
          </p>
          <input
            className="input mt-3 text-center text-lg tracking-[0.3em]"
            name="code"
            aria-label="Download code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            maxLength={6}
          />
          <Button
            type="submit"
            className="mt-3 w-full gap-2"
            disabled={busy || !code.trim()}
          >
            <Download className="size-4" />
            {busy ? "Checking..." : "Download signed PDF"}
          </Button>
          <button
            type="button"
            onClick={requestCode}
            disabled={busy}
            className="mt-2 text-muted-foreground text-sm underline underline-offset-2 hover:text-foreground disabled:opacity-60"
          >
            Email a new code
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      {notice && <p className="text-muted-foreground text-sm">{notice}</p>}
    </div>
  );
};

export default SensitiveDownload;
