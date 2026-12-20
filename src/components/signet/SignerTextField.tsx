import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import { eitherOrHint } from "@/lib/signet/fieldCompletion";
import { DEFAULT_INK } from "@/lib/signet/ink";
import {
  SENSITIVE_FORMAT_EXAMPLE,
  formatSensitiveInput,
  sensitiveCellCount,
  sensitiveFormatLabel,
} from "@/lib/signet/sensitiveFormat";
import { textFontSizeCqh } from "@/lib/signet/signatureFonts";

import type { SensitiveFormat } from "@/lib/signet/sensitiveFormat";

type Props = {
  field: {
    id: string;
    height: number;
    color?: string | null;
    sensitive?: boolean;
    format?: SensitiveFormat | null;
  };
  /** the box's position and tint on the page */
  style: React.CSSProperties;
  /** focus ring classes while the guide highlights this field */
  ring: string;
  value: string;
  /** a sensitive value that does not match its format */
  invalid: boolean;
  /** one of an unfilled either/or group: the signer fills any one of them */
  fillOneHint: boolean;
  onText: (v: string) => void;
};

/** Mask shown in a tax ID box in place of a hidden digit */
const MASK = "•";

/**
 * A text field the signer fills in place on the page. A sensitive one is masked
 * like a password (with a show toggle), and when it has a tax ID format it
 * brings up the number pad, inserts the dashes as the signer types, and shows
 * one character per box the way the signed PDF prints it
 */
const SignerTextField = ({
  field,
  style,
  ring,
  value,
  invalid,
  fillOneHint,
  onText,
}: Props) => {
  const [isShown, setIsShown] = useState(false);
  const isSensitive = Boolean(field.sensitive);
  const format = isSensitive ? (field.format ?? null) : null;
  const hint = eitherOrHint({ type: "text" });
  const placeholder = fillOneHint
    ? hint
    : format
      ? SENSITIVE_FORMAT_EXAMPLE[format]
      : isSensitive
        ? sensitiveFormatLabel(null)
        : "Text";
  const ink = field.color || DEFAULT_INK;
  const fontSizeCqh = textFontSizeCqh(field.height);

  const toggle = isSensitive && (
    <button
      type="button"
      aria-label={isShown ? "Hide value" : "Show value"}
      aria-pressed={isShown}
      onClick={() => setIsShown((v) => !v)}
      className={`flex h-full shrink-0 items-center px-1 text-muted-foreground hover:text-foreground ${
        // a boxed tax ID uses the whole field for its boxes, so the toggle
        // sits just past its right edge
        format ? "absolute top-0 left-full" : ""
      }`}
    >
      {isShown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
    </button>
  );

  const inputProps = {
    "data-fid": field.id,
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      onText(formatSensitiveInput(e.target.value, format)),
    placeholder,
    "aria-label": isSensitive ? sensitiveFormatLabel(format) : undefined,
    "aria-invalid": invalid || undefined,
    type: isSensitive && !isShown ? "password" : "text",
    inputMode: format ? ("numeric" as const) : undefined,
    autoComplete: isSensitive ? "off" : undefined,
  };

  if (format) {
    const cells = sensitiveCellCount(format);
    // a character's box is 1/cells of the field wide; keep a digit inside it
    // the way the stamp shrinks its type to fit
    const fontSize = `min(${fontSizeCqh}cqh, ${(100 / cells) * 1.5}cqw)`;
    return (
      <div
        style={{
          ...style,
          ...(invalid ? { borderColor: "var(--destructive)" } : {}),
        }}
        className={`rounded border-2 ${ring}`}
        title={fillOneHint ? hint : undefined}
      >
        <div
          style={{ containerType: "size" }}
          className="relative size-full overflow-hidden"
        >
          {/* the real input takes the typing; its own text is hidden and the
          boxes below draw each character centered in its cell */}
          <input
            {...inputProps}
            style={{ fontSize }}
            className="absolute inset-0 size-full min-w-0 border-0 bg-transparent px-1 py-0 text-transparent leading-none caret-transparent placeholder:text-muted-foreground"
          />
          {value && (
            <div
              aria-hidden
              data-testid="tax-id-cells"
              className="pointer-events-none absolute inset-0 flex items-center"
              style={{ color: ink, fontSize }}
            >
              {Array.from({ length: cells }, (_, i) => {
                const ch = value[i] ?? "";
                const shown = ch === "-" || isShown ? ch : ch && MASK;
                return (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: cells are fixed positions
                    key={i}
                    className="flex-1 text-center tabular-nums leading-none"
                  >
                    {shown}
                  </span>
                );
              })}
            </div>
          )}
        </div>
        {toggle}
      </div>
    );
  }

  return (
    <div
      style={{
        ...style,
        containerType: "size",
        ...(invalid ? { borderColor: "var(--destructive)" } : {}),
      }}
      className={`flex items-center overflow-hidden rounded border-2 ${ring}`}
      title={fillOneHint ? hint : undefined}
    >
      <input
        {...inputProps}
        style={{
          color: ink,
          // sized to the box like the stamp, so a short box never clips
          fontSize: `${fontSizeCqh}cqh`,
        }}
        className="size-full min-w-0 border-0 bg-transparent px-1 py-0 leading-none"
      />
      {toggle}
    </div>
  );
};

export default SignerTextField;
