import { Button } from "@omnidotdev/thornberry/button";
import {
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogPortal,
  DialogPositioner,
  DialogRoot,
  DialogTitle,
} from "@omnidotdev/thornberry/dialog";
import { NativeSelect } from "@omnidotdev/thornberry/native-select";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Download,
  FileCheck,
  Loader2,
  Lock,
  ShieldCheck,
  UploadCloud,
  XCircle,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { formatDate } from "@/lib/signet/dateFormat";
import {
  countOutstanding,
  eitherOrHint,
  eitherOrIncomplete,
  guidePlacement,
  guideTargetField,
  isEitherOrMember,
  isFieldIncomplete,
  isTourField,
} from "@/lib/signet/fieldCompletion";
import { DEFAULT_INK } from "@/lib/signet/ink";
import { formatExpiry } from "@/lib/signet/sendOptions";
import { invalidSensitiveFields } from "@/lib/signet/sensitiveFormat";
import {
  SIGNATURE_FONT_OPTIONS,
  markFontSizeCqh,
  signatureFontStyle,
  textFontSizeCqh,
  toSignatureFont,
} from "@/lib/signet/signatureFonts";
import LabeledCheckbox from "./LabeledCheckbox";
import {
  PdfPageSurface,
  ViewerControls,
  pageBoxStyle,
  usePdfBytes,
  usePdfDocument,
} from "./PdfPages";
import SensitiveDownload from "./SensitiveDownload";
import SignerTextField from "./SignerTextField";

import type { SensitiveFormat } from "@/lib/signet/sensitiveFormat";
import type { SignatureFont } from "@/lib/signet/signatureFonts";

interface Field {
  id: string;
  type:
    | "signature"
    | "initials"
    | "date"
    | "text"
    | "checkbox"
    | "dropdown"
    | "radio";
  options?: string[] | null;
  required?: boolean;
  groupId?: string | null;
  /** a text field whose value is encrypted, shown masked, and never emailed */
  sensitive?: boolean;
  /** the tax ID shape a sensitive text field enforces */
  format?: SensitiveFormat | null;
  /** date style for a date field: iso | us | eu | long */
  dateFormat?: string | null;
  /** ink for this field's mark, as #rrggbb; null uses the default */
  color?: string | null;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface FillData {
  documentName: string;
  signerName: string;
  signerColor?: string | null;
  alreadySigned: boolean;
  documentCompleted: boolean;
  waitingFor: string | null;
  /** why this link can no longer be signed, null while it is open */
  closed?: "voided" | "expired" | null;
  /** the sender's note to signers */
  message?: string | null;
  /** when the request stops accepting signatures (ISO) */
  expiresAt?: string | null;
  pdfBase64: string;
  fields: Field[];
  /** the document has sensitive fields, so its signed copy needs a code */
  sensitive?: boolean;
}

const SIG_STORAGE_KEY = "signet.sig";

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

/**
 * The native signer page: renders the document with pdf.js, overlays the
 * signer's fields, and lets them adopt a signature (typed or drawn), fill text
 * fields in place, and sign. Date fields fill automatically. Runs entirely on
 * the client (pdf.js touches the DOM), hosted on the app origin.
 */
/** A signer-facing message for a failed one-time-code check */
const otpMessage = (error?: string): string => {
  switch (error) {
    case "expired":
      return "That code has expired. Resend to get a new one.";
    case "too_many_attempts":
      return "Too many attempts. Resend to get a new code.";
    case "no_code":
      return "Resend a code to continue.";
    default:
      return "That code is not right. Check it and try again.";
  }
};

const SignerFill = ({
  token,
  basePath,
  savedSignatureUrl,
  backHref,
}: {
  /** public signer flow: the capability token from the emailed link */
  token?: string;
  /**
   * authenticated in-app flow: an app-origin base path whose GET/POST and
   * /decline mirror the token endpoints, with the capability resolved
   * server-side so it never reaches the browser
   */
  basePath?: string;
  /**
   * when set, the signed-in user's saved signature is loaded from and written
   * back to this endpoint, so it is reused across their documents and devices
   */
  savedSignatureUrl?: string;
  /** when set (in-app flow), the completion screen links back here */
  backHref?: string;
}) => {
  const base = basePath ?? `/api/signet/sign/${token}`;
  const [data, setData] = useState<FillData | null>(null);
  const [state, setState] = useState<
    "loading" | "error" | "notfound" | "locked" | "verify" | "ready"
  >("loading");
  const [accessCode, setAccessCode] = useState("");
  const [codeError, setCodeError] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [otpEmail, setOtpEmail] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);
  const pdfBytes = usePdfBytes(
    data && !data.alreadySigned && !data.waitingFor && !data.closed
      ? data.pdfBase64
      : null,
  );
  const { pdf, pages, error: pdfError } = usePdfDocument(pdfBytes);
  const [zoom, setZoom] = useState(1);
  const docRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"type" | "draw" | "upload">("type");
  const [typedName, setTypedName] = useState("");
  // handwriting style of a typed signature, previewed here and embedded into
  // the signed PDF by the API
  const [signatureFont, setSignatureFont] = useState<SignatureFont>("classic");
  const [drawnImage, setDrawnImage] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [textValues, setTextValues] = useState<Record<string, string>>({});
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [completedAll, setCompletedAll] = useState(false);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [declining, setDeclining] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  // sensitive fields whose value does not match their format, flagged inline
  const [invalidIds, setInvalidIds] = useState<string[]>([]);

  const uploadRef = useRef<HTMLInputElement>(null);
  const padRef = useRef<HTMLCanvasElement>(null);
  const adoptRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<[number, number]>([0, 0]);

  // Load the signer's fill data, forwarding an access code when one is entered
  const load = useCallback(
    async (code?: string): Promise<void> => {
      try {
        const res = await fetch(base, {
          headers: code ? { "x-signet-access-code": code } : {},
        });
        if (res.status === 404) {
          setState("notfound");
          return;
        }
        if (res.status === 401) {
          setCodeError(Boolean(code));
          setState("locked");
          return;
        }
        // identity verification required: show the one-time-code screen
        if (res.status === 403) {
          const body = (await res.json().catch(() => ({}))) as {
            verify?: boolean;
            email?: string | null;
          };
          if (body.verify) {
            setOtpEmail(body.email ?? null);
            setState("verify");
            return;
          }
          throw new Error();
        }
        if (!res.ok) throw new Error();
        const body = (await res.json()) as FillData;
        setData(body);
        setTypedName(body.signerName);
        setState("ready");
      } catch {
        setState("error");
      }
    },
    [base],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessCode.trim() || unlocking) return;
    setUnlocking(true);
    setCodeError(false);
    await load(accessCode.trim());
    setUnlocking(false);
  };

  // Submit the emailed one-time code; on success, reload into the fill page
  const submitOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim() || otpBusy) return;
    setOtpBusy(true);
    setOtpError(null);
    try {
      const res = await fetch(`${base}/otp/verify`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: otpCode.trim() }),
      });
      if (res.ok) {
        setOtpCode("");
        setState("loading");
        await load();
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setOtpError(otpMessage(body.error));
    } catch {
      setOtpError("Something went wrong. Please try again.");
    } finally {
      setOtpBusy(false);
    }
  };

  const resendOtp = async () => {
    if (otpBusy) return;
    setOtpBusy(true);
    setOtpError(null);
    try {
      await fetch(`${base}/otp/request`, { method: "POST" });
    } catch {
      // best effort; the signer can try again
    } finally {
      setOtpBusy(false);
    }
  };

  // On touch devices drawing a signature is natural, so lead with Draw; on a
  // desktop pointer typing is faster and more legible, so lead with Type.
  // Compute after mount to keep the first client paint matching the server.
  const [coarsePointer, setCoarsePointer] = useState(false);
  useEffect(() => {
    try {
      const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      setCoarsePointer(coarse);
      // lead with Draw on touch; a saved signature (loaded next) overrides this
      if (coarse) setMode("draw");
    } catch {
      // matchMedia unavailable, keep the desktop default
    }
  }, []);

  // Restore a previously adopted signature: from the signed-in user's saved
  // signature when available (reused across devices), else from this device's
  // local storage for anonymous signers
  useEffect(() => {
    const applySaved = (saved: {
      name?: string | null;
      image?: string | null;
      kind?: string;
      font?: string | null;
    }) => {
      if (saved.name) setTypedName(saved.name);
      setSignatureFont(toSignatureFont(saved.font));
      if (saved.image) {
        if (saved.kind === "upload") {
          setUploadedImage(saved.image);
          setMode("upload");
        } else {
          setDrawnImage(saved.image);
          setMode("draw");
        }
      }
    };
    if (savedSignatureUrl) {
      let cancelled = false;
      void (async () => {
        try {
          const res = await fetch(savedSignatureUrl);
          if (!res.ok) return;
          const body = (await res.json()) as {
            signature?: {
              typedName?: string | null;
              image?: string | null;
              mode?: string;
              font?: string | null;
            } | null;
          };
          const sig = body.signature;
          if (!sig || cancelled) return;
          applySaved({
            name: sig.typedName,
            image: sig.image,
            kind: sig.mode,
            font: sig.font,
          });
        } catch {
          // no saved signature, fine
        }
      })();
      return () => {
        cancelled = true;
      };
    }
    try {
      applySaved(JSON.parse(localStorage.getItem(SIG_STORAGE_KEY) ?? "{}"));
    } catch {
      // no saved signature, fine
    }
  }, [savedSignatureUrl]);

  // Adopt a signature from an uploaded image file
  const onUploadFile = (f: File | null) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setUploadedImage(reader.result);
    };
    reader.readAsDataURL(f);
  };

  useEffect(() => {
    if (pdfError) setState("error");
  }, [pdfError]);

  // Signature pad drawing
  const padPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pad = padRef.current;
    if (!pad) return [0, 0] as const;
    const r = pad.getBoundingClientRect();
    return [
      (e.clientX - r.left) * (pad.width / r.width),
      (e.clientY - r.top) * (pad.height / r.height),
    ] as const;
  };

  const padCtx = () => padRef.current?.getContext("2d") ?? null;

  const onPadDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = padCtx();
    if (!ctx) return;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = DEFAULT_INK;
    drawingRef.current = true;
    lastRef.current = padPoint(e) as [number, number];
    padRef.current?.setPointerCapture(e.pointerId);
  };
  const onPadMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = padCtx();
    if (!ctx) return;
    const [x, y] = padPoint(e);
    const [lx, ly] = lastRef.current;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(x, y);
    ctx.stroke();
    lastRef.current = [x, y];
  };
  const onPadUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const pad = padRef.current;
    if (pad) setDrawnImage(pad.toDataURL("image/png"));
  };
  const clearPad = () => {
    const pad = padRef.current;
    const ctx = padCtx();
    if (pad && ctx) ctx.clearRect(0, 0, pad.width, pad.height);
    setDrawnImage(null);
  };

  const activeImage =
    mode === "draw" ? drawnImage : mode === "upload" ? uploadedImage : null;
  const sigCount =
    data?.fields.filter((f) => f.type === "signature" || f.type === "initials")
      .length ?? 0;
  const hasDates = data?.fields.some((f) => f.type === "date") ?? false;
  const today = new Date().toISOString().slice(0, 10);

  const focusAdopt = useCallback(() => {
    adoptRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);

  // the required fields a signer must act on, top-to-bottom, for the "next
  // field" tour (dates fill automatically and optional fields are skipped)
  const tourFields = useMemo(
    () =>
      (data?.fields ?? [])
        .filter(isTourField)
        .sort((a, b) => a.page - b.page || b.y - a.y),
    [data],
  );

  // required text fields or checkboxes sharing a group are either/or: filling
  // any one of them completes the rest
  const isIncomplete = useMemo(
    () =>
      eitherOrIncomplete(data?.fields ?? [], (f: Field) =>
        isFieldIncomplete(f, {
          textValue: textValues[f.id] ?? "",
          hasSignature: Boolean(typedName.trim() || activeImage),
        }),
      ),
    [data, textValues, typedName, activeImage],
  );

  const incompleteCount = countOutstanding(tourFields, isIncomplete);

  // the next field that still needs the signer's input, in reading order; the
  // guide points here and retires once everything is filled
  const nextField = useMemo(
    () => tourFields.find(isIncomplete) ?? null,
    [tourFields, isIncomplete],
  );

  // A signature is pre-filled from the signer's name, so every signature field
  // counts as "complete" from the first paint and `nextField` is null; the
  // guide would then vanish before the signer has even seen where their
  // signature lands, which on a multi-page document means no prompt to scroll
  // down to it at all. guideTargetField falls back to the signature to review.
  // The target is persistent: the guide's visibility is driven purely by whether
  // this target is on screen (below), so scrolling away from the signature
  // brings the guide back to lead the signer down to it again
  const guideTarget = useMemo(
    () => guideTargetField(tourFields, isIncomplete),
    [tourFields, isIncomplete],
  );

  // scroll a field to center and nudge the signer into it: a text field takes
  // focus, a signature field pulls up to the adopt box while still empty
  const focusField = useCallback(
    (field: Field) => {
      const el = document.querySelector<HTMLElement>(
        `[data-fid="${field.id}"]`,
      );
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightId(field.id);
      if (field.type === "text") setTimeout(() => el.focus(), 350);
      else if (isIncomplete(field)) focusAdopt();
      setTimeout(
        () => setHighlightId((id) => (id === field.id ? null : id)),
        1600,
      );
    },
    [isIncomplete, focusAdopt],
  );

  // the floating guide is a navigation aid, so it only shows when the next
  // field is off screen: it fades out once that field is in view and points up
  // or down toward it, matching the guided-signing pattern
  const [guide, setGuide] = useState<{ show: boolean; dir: "up" | "down" }>({
    show: false,
    dir: "down",
  });

  useEffect(() => {
    // nothing to point at, or the document (and its field overlays) have not
    // rendered yet, so there is nothing to measure against
    if (!guideTarget || pages.length === 0) {
      setGuide((g) => (g.show ? { show: false, dir: g.dir } : g));
      return;
    }
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = document.querySelector<HTMLElement>(
        `[data-fid="${guideTarget.id}"]`,
      );
      if (!el) {
        setGuide((g) => (g.show ? { show: false, dir: g.dir } : g));
        return;
      }
      const vh = window.innerHeight || document.documentElement.clientHeight;
      // the sticky header and toolbar cover the top; the guide's own strip
      // covers the bottom
      // the sticky toolbar covers the top of the document only when it sits
      // above it; beside it (wide screens) only the site header does
      const rect = el.getBoundingClientRect();
      const bar = toolbarRef.current?.getBoundingClientRect();
      const toolbar =
        bar && bar.left < rect.right && bar.right > rect.left ? bar.bottom : 64;
      const next = guidePlacement(rect, {
        top: Math.max(toolbar, 0),
        bottom: vh - 80,
      });
      setGuide((g) => (g.show === next.show && g.dir === next.dir ? g : next));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [guideTarget, pages.length]);

  // flag sensitive fields whose value does not match their format, and take
  // the signer to the first one
  const flagInvalid = (ids: string[]) => {
    setInvalidIds(ids);
    setSubmitError(
      "Check the highlighted tax ID. It is not a valid SSN or EIN.",
    );
    const first = data?.fields.find((f) => ids.includes(f.id));
    if (first) focusField(first);
  };

  const finish = async () => {
    const name = typedName.trim();
    if (!agreed) {
      setSubmitError(
        "Please agree to sign electronically before you continue.",
      );
      return;
    }
    if (sigCount > 0 && !name && !activeImage) {
      setSubmitError("Type, draw, or upload your signature first.");
      return;
    }
    // every required field must be filled before submitting
    if (incompleteCount > 0 && nextField) {
      setSubmitError("Please complete all required fields before signing.");
      focusField(nextField);
      return;
    }
    // a tax ID must match its format before it is sent
    const invalid = invalidSensitiveFields(data?.fields ?? [], textValues);
    if (invalid.length > 0) {
      flagInvalid(invalid);
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(base, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          signature: name,
          signatureImage: activeImage ? activeImage.split(",")[1] : null,
          signatureFont: mode === "type" ? signatureFont : null,
          textValues,
          consent: true,
          accessCode: accessCode.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as {
          error?: string;
          fields?: string[];
        };
        if (err.error === "invalid_format") {
          flagInvalid(err.fields ?? []);
          setSubmitting(false);
          return;
        }
        if (err.error === "missing_required") {
          setSubmitError("Please complete all required fields before signing.");
          setSubmitting(false);
          if (nextField) focusField(nextField);
          return;
        }
        // the request closed while this page was open
        if (err.error === "expired" || err.error === "voided") {
          setData((d) =>
            d ? { ...d, closed: err.error as "expired" | "voided" } : d,
          );
          setSubmitting(false);
          return;
        }
        throw new Error();
      }
      const body = (await res.json().catch(() => ({}))) as {
        completed?: boolean;
      };
      setCompletedAll(body.completed === true);
      // remember the adopted signature for next time: to the signed-in user's
      // account when available (reused across devices), else to this device
      if (savedSignatureUrl) {
        void fetch(savedSignatureUrl, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            typedName: mode === "type" ? name : null,
            image: activeImage ?? null,
            mode,
            font: mode === "type" ? signatureFont : null,
          }),
        }).catch(() => {
          // saving the signature is best-effort
        });
      } else {
        try {
          localStorage.setItem(
            SIG_STORAGE_KEY,
            JSON.stringify({
              name,
              image: activeImage ?? null,
              kind: mode,
              font: mode === "type" ? signatureFont : null,
            }),
          );
        } catch {
          // storing the adopted signature is best-effort
        }
      }
      setDone(true);
    } catch {
      setSubmitError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const decline = async () => {
    setDeclining(true);
    try {
      const res = await fetch(`${base}/decline`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          reason: declineReason.trim() || undefined,
          accessCode: accessCode.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error();
      setDeclineOpen(false);
      setDeclined(true);
    } catch {
      setSubmitError("Could not decline right now. Please try again.");
      setDeclineOpen(false);
    } finally {
      setDeclining(false);
    }
  };

  // --- States that don't render the document ---

  if (declined) {
    return (
      <div className="mx-auto w-full max-w-md px-5 py-16 text-center">
        <XCircle className="mx-auto size-10 text-muted-foreground" />
        <h1 className="mt-4 font-semibold text-2xl tracking-tight">
          You declined to sign
        </h1>
        <p className="mt-2 text-muted-foreground text-sm">
          The sender has been notified, and this document can no longer be
          signed.
        </p>
      </div>
    );
  }

  if (state === "loading") {
    return <Centered>Loading the document.</Centered>;
  }
  if (state === "notfound") {
    return (
      <Centered>This signing link is not valid or has been revoked.</Centered>
    );
  }
  if (state === "error") {
    return <Centered>Could not load the document. Please try again.</Centered>;
  }
  if (state === "locked") {
    return (
      <div className="mx-auto w-full max-w-sm px-5 py-20 text-center">
        <Lock className="mx-auto size-8 text-muted-foreground" />
        <h1 className="mt-4 font-semibold text-xl tracking-tight">
          Enter your access code
        </h1>
        <p className="mt-2 text-muted-foreground text-sm">
          The sender protected this document with an access code. Enter the code
          they shared with you to open it.
        </p>
        <form onSubmit={submitCode} className="mt-6">
          <input
            className="input text-center"
            value={accessCode}
            onChange={(e) => setAccessCode(e.target.value)}
            placeholder="Access code"
            // biome-ignore lint/a11y/noAutofocus: a single-purpose unlock screen
            autoFocus
          />
          {codeError && (
            <p className="mt-2 text-destructive text-sm">
              That code is not correct. Please try again.
            </p>
          )}
          <Button
            type="submit"
            className="mt-4 w-full"
            disabled={unlocking || !accessCode.trim()}
          >
            {unlocking ? "Checking..." : "Open document"}
          </Button>
        </form>
      </div>
    );
  }
  if (state === "verify") {
    return (
      <div className="mx-auto w-full max-w-sm px-5 py-20 text-center">
        <ShieldCheck className="mx-auto size-8 text-muted-foreground" />
        <h1 className="mt-4 font-semibold text-xl tracking-tight">
          Verify it is you
        </h1>
        <p className="mt-2 text-muted-foreground text-sm">
          {otpEmail
            ? `We emailed a code to ${otpEmail}. Enter it to open the document.`
            : "We emailed you a code. Enter it to open the document."}
        </p>
        <form onSubmit={submitOtp} className="mt-6">
          <input
            className="input text-center text-lg tracking-[0.3em]"
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            maxLength={6}
            // biome-ignore lint/a11y/noAutofocus: a single-purpose verify screen
            autoFocus
          />
          {otpError && (
            <p className="mt-2 text-destructive text-sm">{otpError}</p>
          )}
          <Button
            type="submit"
            className="mt-4 w-full"
            disabled={otpBusy || !otpCode.trim()}
          >
            {otpBusy ? "Checking..." : "Verify and continue"}
          </Button>
        </form>
        <button
          type="button"
          onClick={resendOtp}
          disabled={otpBusy}
          className="mt-4 text-muted-foreground text-sm underline underline-offset-2 hover:text-foreground disabled:opacity-60"
        >
          Resend code
        </button>
      </div>
    );
  }
  if (!data) return null;

  if (done || data.alreadySigned) {
    return (
      <div className="mx-auto w-full max-w-md px-5 py-16 text-center">
        <CheckCircle2 className="mx-auto size-10 text-primary" />
        <h1 className="mt-4 font-semibold text-2xl tracking-tight">
          {data.documentName}
        </h1>
        <p className="mt-2 text-muted-foreground text-sm">
          Thank you. This document has your signature.
          {!(completedAll || data.documentCompleted) &&
            (data.sensitive
              ? " You will be emailed a link to the final copy once everyone has signed."
              : " You will be emailed the final copy once everyone has signed.")}
        </p>
        <div
          className={`mt-6 flex flex-col items-center justify-center gap-3 ${
            // a sealed copy's code steps need the full column; plain
            // downloads sit side by side
            data.sensitive ? "" : "sm:flex-row"
          }`}
        >
          {backHref ? (
            <a href={backHref}>
              <Button className="gap-2">View document</Button>
            </a>
          ) : !(completedAll || data.documentCompleted) ? null : (
            <>
              {data.sensitive ? (
                <SensitiveDownload
                  base={base}
                  documentName={data.documentName}
                />
              ) : (
                <a href={`${base}/download`}>
                  <Button className="gap-2">
                    <Download className="size-4" /> Download signed PDF
                  </Button>
                </a>
              )}
              <a href={`${base}/certificate`}>
                <Button variant="outline" className="gap-2">
                  <FileCheck className="size-4" /> Certificate of completion
                </Button>
              </a>
            </>
          )}
        </div>
      </div>
    );
  }

  if (data.closed) {
    return (
      <div className="mx-auto w-full max-w-md px-5 py-16 text-center">
        <XCircle className="mx-auto size-10 text-muted-foreground" />
        <h1 className="mt-4 font-semibold text-2xl tracking-tight">
          {data.closed === "expired"
            ? "This request has expired"
            : "This request was canceled"}
        </h1>
        <p className="mt-2 text-muted-foreground text-sm">
          {data.documentName} can no longer be signed here. If you still need to
          sign it, contact the sender.
        </p>
      </div>
    );
  }

  if (data.waitingFor) {
    return (
      <div className="mx-auto w-full max-w-md px-5 py-16 text-center">
        <h1 className="font-semibold text-2xl tracking-tight">
          {data.documentName}
        </h1>
        <p className="mt-3 text-muted-foreground text-sm">
          This document is signed in order, and it is not your turn yet. You
          will be emailed a link once {data.waitingFor} has signed.
        </p>
      </div>
    );
  }

  // --- The signing surface ---

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10">
      <h1 className="font-semibold text-2xl tracking-tight">
        {data.documentName}
      </h1>
      <p className="mt-1 text-muted-foreground text-sm">
        {data.signerName}, review the document and sign where it is highlighted.
        {data.expiresAt && ` Please sign by ${formatExpiry(data.expiresAt)}.`}
      </p>
      {data.message && (
        <blockquote className="mt-4 max-w-2xl whitespace-pre-line rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm">
          {data.message}
        </blockquote>
      )}

      {/* On wide screens the document takes the main column and the signing
          controls stay in view beside it; on narrow ones they stack */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3 lg:items-start">
        <aside className="lg:sticky lg:top-20 lg:order-2 lg:max-h-screen lg:overflow-y-auto lg:overscroll-contain lg:pb-24">
          {/* Adopt signature */}
          <div
            ref={adoptRef}
            className="rounded-2xl border border-border bg-card p-5"
          >
            <span className="font-medium text-sm">Adopt your signature</span>
            <div className="mt-3 inline-flex rounded-lg border border-border bg-muted/50 p-1 text-sm">
              {(coarsePointer
                ? (["draw", "type", "upload"] as const)
                : (["type", "draw", "upload"] as const)
              ).map((m) => (
                <TabButton
                  key={m}
                  active={mode === m}
                  onClick={() => setMode(m)}
                >
                  {m === "type" ? "Type" : m === "draw" ? "Draw" : "Upload"}
                </TabButton>
              ))}
            </div>

            {mode === "type" && (
              <>
                <input
                  className="input mt-3"
                  value={typedName}
                  onChange={(e) => setTypedName(e.target.value)}
                  placeholder="Your full name"
                />
                <fieldset className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <legend className="sr-only">Signature style</legend>
                  {SIGNATURE_FONT_OPTIONS.map((o) => (
                    <label
                      key={o.id}
                      className={`flex h-16 cursor-pointer flex-col items-center justify-center gap-0.5 overflow-hidden rounded-lg border px-2 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary ${
                        signatureFont === o.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/60"
                      }`}
                    >
                      <input
                        type="radio"
                        name="signature-font"
                        value={o.id}
                        checked={signatureFont === o.id}
                        onChange={() => setSignatureFont(o.id)}
                        className="sr-only"
                      />
                      <span
                        className="max-w-full truncate text-lg text-slate-800"
                        style={signatureFontStyle(o.id)}
                      >
                        {typedName.trim() || "Your name"}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {o.label}
                      </span>
                    </label>
                  ))}
                </fieldset>
              </>
            )}
            {mode === "draw" && (
              <div className="mt-3">
                <canvas
                  ref={padRef}
                  width={420}
                  height={120}
                  onPointerDown={onPadDown}
                  onPointerMove={onPadMove}
                  onPointerUp={onPadUp}
                  className="w-full max-w-[420px] touch-none rounded-lg border border-border border-dashed bg-background"
                />
                <button
                  type="button"
                  onClick={clearPad}
                  className="mt-1 text-muted-foreground text-sm underline-offset-4 hover:underline"
                >
                  Clear
                </button>
              </div>
            )}
            {mode === "upload" && (
              <div className="mt-3">
                {uploadedImage ? (
                  <div className="flex max-w-[420px] items-center justify-center rounded-lg border border-border bg-background p-3">
                    <img
                      src={uploadedImage}
                      alt="Uploaded signature"
                      className="max-h-24 max-w-full"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => uploadRef.current?.click()}
                    className="flex w-full max-w-[420px] flex-col items-center gap-1.5 rounded-lg border border-border border-dashed bg-background px-4 py-6 text-muted-foreground text-sm hover:border-primary/60 hover:bg-muted/40"
                  >
                    <UploadCloud className="size-6" />
                    Upload an image of your signature (PNG or JPG)
                  </button>
                )}
                <input
                  ref={uploadRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  hidden
                  onChange={(e) => onUploadFile(e.target.files?.[0] ?? null)}
                />
                {uploadedImage && (
                  <button
                    type="button"
                    onClick={() => {
                      setUploadedImage(null);
                      if (uploadRef.current) uploadRef.current.value = "";
                    }}
                    className="mt-1 text-muted-foreground text-sm underline-offset-4 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Toolbar */}
          <div
            ref={toolbarRef}
            className="sticky top-16 z-10 mt-6 flex flex-col gap-2 border-border border-b bg-background/90 py-3 backdrop-blur sm:flex-row sm:items-center sm:gap-3"
          >
            <span className="text-muted-foreground text-sm sm:flex-1">
              {sigCount
                ? `Sign in ${sigCount} place${sigCount === 1 ? "" : "s"}${hasDates ? "; dates fill in automatically" : ""}.`
                : "Click Finish to apply your signature."}
            </span>
            <Button
              className="w-full shrink-0 sm:w-auto"
              onClick={finish}
              disabled={submitting || !agreed}
            >
              {submitting ? "Signing..." : "Finish and sign"}
            </Button>
          </div>

          {/* Electronic-records consent (ESIGN / UETA) */}
          <LabeledCheckbox
            long
            className="mt-3"
            checked={agreed}
            onChange={setAgreed}
            label="I agree to sign this document electronically, and that my electronic signature and initials are the legal equivalent of my handwritten signature and are binding."
          />
          {submitError && (
            <p className="mt-2 text-destructive text-sm">{submitError}</p>
          )}
          <button
            type="button"
            onClick={() => setDeclineOpen(true)}
            className="mt-2 text-muted-foreground text-sm underline-offset-4 hover:text-destructive hover:underline"
          >
            Decline to sign
          </button>
        </aside>

        {/* Document */}
        <section
          ref={docRef}
          className="space-y-4 overflow-x-auto rounded-xl bg-muted/40 p-3 lg:order-1 lg:col-span-2"
        >
          {pages.length === 0 ? (
            <>
              <div className="flex items-center justify-center gap-2 py-3 text-muted-foreground text-sm">
                <Loader2 className="size-4 animate-spin" /> Rendering the
                document.
              </div>
              {[0, 1].map((k) => (
                <div
                  key={k}
                  className="mx-auto w-full animate-pulse rounded bg-muted"
                  style={{ maxWidth: 612, aspectRatio: "612 / 792" }}
                />
              ))}
            </>
          ) : (
            pages.map((pg, i) => {
              const pageNo = i + 1;
              return (
                <div
                  key={pageNo}
                  data-page={pageNo}
                  className="relative mx-auto shadow-sm"
                  style={pageBoxStyle(pg, zoom)}
                >
                  {pdf && (
                    <PdfPageSurface pdf={pdf} pageNumber={pageNo} page={pg} />
                  )}
                  {data.fields
                    .filter((f) => f.page === pageNo)
                    .map((f) => (
                      <FieldOverlay
                        key={f.id}
                        field={f}
                        pageWidthPt={pg.widthPt}
                        pageHeightPt={pg.heightPt}
                        today={today}
                        typedName={typedName}
                        signatureFont={
                          mode === "type" ? signatureFont : "classic"
                        }
                        image={activeImage}
                        highlight={highlightId === f.id}
                        color={data.signerColor || "#be6221"}
                        textValue={textValues[f.id] ?? ""}
                        invalid={invalidIds.includes(f.id)}
                        fillOneHint={isEitherOrMember(f) && isIncomplete(f)}
                        onText={(v) => {
                          if (invalidIds.includes(f.id))
                            setInvalidIds((ids) =>
                              ids.filter((id) => id !== f.id),
                            );
                          setTextValues((prev) => {
                            // selecting a radio clears its group siblings, and
                            // so does ticking a "choose one" checkbox
                            const isExclusive =
                              f.type === "radio" ||
                              (f.type === "checkbox" &&
                                isEitherOrMember(f) &&
                                v === "true");
                            if (isExclusive && f.groupId) {
                              const next = { ...prev };
                              for (const other of data.fields) {
                                if (
                                  other.type === f.type &&
                                  other.groupId === f.groupId
                                ) {
                                  next[other.id] = "";
                                }
                              }
                              next[f.id] = v;
                              return next;
                            }
                            return { ...prev, [f.id]: v };
                          });
                        }}
                        onAdoptClick={focusAdopt}
                      />
                    ))}
                </div>
              );
            })
          )}
        </section>
      </div>

      <ViewerControls
        containerRef={docRef}
        pageCount={pages.length}
        zoom={zoom}
        onZoom={setZoom}
      />

      {/* Floating guide to the next field (or back to the signature): shown
          only while that field is off screen, pointing up or down toward it */}
      {pages.length > 0 && guideTarget && guide.show && (
        <button
          type="button"
          onClick={() => focusField(guideTarget)}
          className="fixed bottom-6 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-medium text-primary-foreground text-sm shadow-lg transition-colors hover:bg-primary/90"
        >
          {guide.dir === "up" ? (
            <ArrowUp className="size-4" />
          ) : (
            <ArrowDown className="size-4" />
          )}
          {isEitherOrMember(guideTarget) && isIncomplete(guideTarget)
            ? `${eitherOrHint(guideTarget)}${incompleteCount > 1 ? ` (${incompleteCount} left)` : ""}`
            : incompleteCount > 1
              ? `Next field (${incompleteCount} left)`
              : incompleteCount === 1
                ? "Go to next field"
                : "Go to your signature"}
        </button>
      )}

      {/* Decline to sign */}
      <DialogRoot
        open={declineOpen}
        onOpenChange={(e) => {
          if (declining) return;
          setDeclineOpen(e.open);
        }}
        closeOnEscape={!declining}
        closeOnInteractOutside={!declining}
      >
        <DialogPortal>
          <DialogBackdrop />
          <DialogPositioner>
            <DialogContent>
              <div className="flex flex-col gap-1.5">
                <DialogTitle>Decline to sign?</DialogTitle>
                <DialogDescription>
                  This voids the document for everyone, and it can no longer be
                  signed. The sender will be notified.
                </DialogDescription>
              </div>
              <textarea
                className="input min-h-20"
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                placeholder="Reason (optional)"
              />
              <div className="flex justify-end gap-2">
                <Button
                  variant="ghost"
                  disabled={declining}
                  onClick={() => setDeclineOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  disabled={declining}
                  onClick={decline}
                >
                  {declining ? "Declining..." : "Decline to sign"}
                </Button>
              </div>
            </DialogContent>
          </DialogPositioner>
        </DialogPortal>
      </DialogRoot>
    </div>
  );
};

const FieldOverlay = ({
  field,
  pageWidthPt,
  pageHeightPt,
  today,
  typedName,
  signatureFont,
  image,
  highlight,
  color,
  textValue,
  invalid = false,
  fillOneHint = false,
  onText,
  onAdoptClick,
}: {
  field: Field;
  pageWidthPt: number;
  pageHeightPt: number;
  today: string;
  typedName: string;
  /** handwriting style the typed mark previews in */
  signatureFont: SignatureFont;
  image: string | null;
  highlight: boolean;
  /** this signer's color, used to tint their fields */
  color: string;
  textValue: string;
  /** a sensitive value that does not match its format */
  invalid?: boolean;
  /** one of an unfilled either/or group: the signer fills any one of them */
  fillOneHint?: boolean;
  onText: (v: string) => void;
  onAdoptClick: () => void;
}) => {
  // position proportionally so overlays track the page as it scales to fit
  const pct = (n: number, total: number) => `${(n / total) * 100}%`;
  const base: React.CSSProperties = {
    position: "absolute",
    left: pct(field.x, pageWidthPt),
    top: pct(pageHeightPt - field.y - field.height, pageHeightPt),
    width: pct(field.width, pageWidthPt),
    height: pct(field.height, pageHeightPt),
  };
  const tint = `${color}26`; // ~15% alpha
  const style: React.CSSProperties = {
    ...base,
    borderColor: color,
    background: tint,
  };
  const name = typedName.trim();
  const ring = highlight ? "ring-2 ring-primary ring-offset-2" : "";

  if (field.type === "checkbox") {
    const checked = textValue === "true";
    return (
      <button
        type="button"
        data-fid={field.id}
        aria-pressed={checked}
        aria-label={fillOneHint ? eitherOrHint(field) : undefined}
        title={fillOneHint ? eitherOrHint(field) : undefined}
        onClick={() => onText(checked ? "" : "true")}
        style={{
          ...base,
          borderColor: color,
          background: checked ? `${color}33` : tint,
        }}
        className={`flex cursor-pointer items-center justify-center rounded border-2 ${ring}`}
      >
        {checked && (
          <Check className="size-[80%]" style={{ color }} strokeWidth={3} />
        )}
      </button>
    );
  }

  if (field.type === "dropdown") {
    return (
      <div style={style} className={`overflow-hidden rounded border-2 ${ring}`}>
        <NativeSelect
          data-fid={field.id}
          value={textValue}
          onChange={(e) => onText(e.target.value)}
          size="sm"
          className="size-full"
          selectClassName="h-full border-0 text-slate-800 shadow-none"
        >
          <option value="">Select...</option>
          {(field.options ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </NativeSelect>
      </div>
    );
  }

  if (field.type === "radio") {
    // one button of a radio group: an outlined circle (filled when chosen) and
    // its label; selecting it clears the group's other buttons
    const selected = textValue === "selected";
    const label = field.options?.[0] ?? "";
    return (
      <button
        type="button"
        data-fid={field.id}
        aria-pressed={selected}
        onClick={() => onText("selected")}
        style={{ ...base, background: "transparent" }}
        className={`flex items-center gap-1.5 overflow-hidden px-0.5 text-left ${ring}`}
      >
        <span
          className="flex shrink-0 items-center justify-center rounded-full border"
          style={{ borderColor: color, width: "0.9em", height: "0.9em" }}
        >
          {selected && (
            <span
              className="rounded-full"
              style={{ background: color, width: "0.5em", height: "0.5em" }}
            />
          )}
        </span>
        <span className="truncate text-slate-800 text-xs">{label}</span>
      </button>
    );
  }

  if (field.type === "date") {
    // the date signed: filled in by Signet when the signer finishes, never
    // typed, so it previews exactly as it will be stamped (left on the line,
    // body-copy size, shrunk to fit the box)
    return (
      <div
        data-fid={field.id}
        title="Date signed, filled in automatically"
        style={{ ...style, containerType: "size", paddingInline: "2cqh" }}
        className={`flex items-end overflow-hidden rounded border-2 ${ring}`}
      >
        <FitText
          text={formatDate(today, field.dateFormat)}
          fieldHeightPt={field.height}
          style={{
            fontSize: `${textFontSizeCqh(field.height)}cqh`,
            color: field.color || DEFAULT_INK,
          }}
          className="font-sans"
        />
      </div>
    );
  }

  if (field.type === "text") {
    return (
      <SignerTextField
        field={field}
        style={style}
        ring={ring}
        value={textValue}
        invalid={invalid}
        fillOneHint={fillOneHint}
        onText={onText}
      />
    );
  }

  // signature or initials
  const isInitials = field.type === "initials";
  const mark = isInitials ? initialsOf(name) : name;
  const filled = Boolean(image || name);

  return (
    <button
      type="button"
      onClick={onAdoptClick}
      style={{
        ...base,
        // the mark inside sizes itself in container query units of this box
        containerType: "size",
        paddingInline: filled ? "2cqh" : undefined,
        borderColor: color,
        // stays tinted once filled so the signer can always see where they sign
        background: filled ? tint : `${color}40`,
      }}
      data-fid={field.id}
      // a filled mark sits on the line at the left, where the stamp draws it,
      // and a handwriting flourish may rise past the box as on the signed PDF
      className={`flex cursor-pointer rounded border-2 ${
        filled
          ? "items-end justify-start overflow-visible"
          : "items-center justify-center overflow-hidden"
      } ${ring}`}
    >
      {image ? (
        <img src={image} alt="signature" className="max-h-full max-w-full" />
      ) : name ? (
        <SignatureMark
          text={mark}
          font={signatureFont}
          fieldHeightPt={field.height}
          ink={field.color}
        />
      ) : (
        <span
          className="font-semibold text-xs uppercase tracking-wide"
          style={{ color }}
        >
          {isInitials ? "Initials" : "Sign"}
        </span>
      )}
    </button>
  );
};

/**
 * A typed signature or initials drawn inside its field box the way the signed
 * PDF will show it: sized to the box height (container query units, so it
 * tracks the page as it scales) with the style's optical factor, then shrunk to
 * fit the box width when the name is too long, like the stamp's width fit
 */
/** The stamp draws text with its baseline this far above the field bottom */
const STAMP_BASELINE_PT = 2;

const SignatureMark = ({
  text,
  font,
  fieldHeightPt,
  ink,
}: {
  text: string;
  font: SignatureFont;
  fieldHeightPt: number;
  /** the sender's chosen ink, as on the signed PDF; default ink when unset */
  ink?: string | null;
}) => {
  const { fontSize: _previewSize, ...face } = signatureFontStyle(font);
  return (
    <FitText
      text={text}
      fieldHeightPt={fieldHeightPt}
      className="font-semibold"
      style={{
        ...face,
        fontSize: `${markFontSizeCqh(fieldHeightPt, font)}cqh`,
        color: ink || DEFAULT_INK,
      }}
    />
  );
};

/**
 * One line of text inside a field box, drawn the way the stamp draws it: sized
 * in container query units of the box (so it tracks the page as it scales),
 * shrunk to fit the box width when too long, and with its baseline `baselinePt`
 * points above the box bottom (the stamp's baseline). The baseline is measured
 * from a probe rather than assumed, since every face carries its own ascent and
 * descent
 */
const FitText = ({
  text,
  style,
  fieldHeightPt,
  baselinePt = STAMP_BASELINE_PT,
  className = "",
}: {
  text: string;
  style: React.CSSProperties;
  fieldHeightPt: number;
  baselinePt?: number;
  className?: string;
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const [place, setPlace] = useState({ fit: 1, shift: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    const probe = probeRef.current;
    const box = el?.parentElement;
    if (!el || !probe || !box) return;
    const measure = () => {
      const cs = getComputedStyle(box);
      const pad =
        Number.parseFloat(cs.paddingLeft) + Number.parseFloat(cs.paddingRight);
      const room = box.clientWidth - (Number.isFinite(pad) ? pad : 0);
      const natural = el.scrollWidth;
      const fit = natural > room && natural > 0 ? room / natural : 1;
      // the probe sits on the baseline; scaling from the bottom shrinks its
      // distance from the bottom by the same factor
      const baselineFromBottom = el.offsetHeight - probe.offsetTop;
      const want = (box.clientHeight * baselinePt) / fieldHeightPt;
      setPlace({ fit, shift: fit * baselineFromBottom - want });
    };
    measure();
    // re-measure when the box resizes (the page scales) or the text does (new
    // text or face); transforms do not change layout size, so this cannot feed
    // back into itself
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(el);
    return () => observer.disconnect();
  }, [baselinePt, fieldHeightPt]);

  return (
    <span
      ref={ref}
      className={`relative whitespace-nowrap leading-none ${className}`}
      style={{
        ...style,
        transform: `translateY(${place.shift}px) scale(${place.fit})`,
        transformOrigin: "left bottom",
      }}
    >
      {text}
      <span
        ref={probeRef}
        aria-hidden
        className="inline-block h-0 w-0 align-baseline"
      />
    </span>
  );
};

const TabButton = ({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
      active
        ? "bg-background text-foreground shadow-sm"
        : "text-muted-foreground hover:text-foreground"
    }`}
  >
    {children}
  </button>
);

const Centered = ({ children }: { children: React.ReactNode }) => (
  <div className="mx-auto w-full max-w-md px-5 py-20 text-center text-muted-foreground text-sm">
    {children}
  </div>
);

export default SignerFill;
