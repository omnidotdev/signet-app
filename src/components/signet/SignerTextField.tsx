import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import { eitherOrHint } from "@/lib/signet/fieldCompletion";
import { DEFAULT_INK } from "@/lib/signet/ink";
import {
  SENSITIVE_FORMAT_EXAMPLE,
  formatSensitiveInput,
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

/**
 * A text field the signer fills in place on the page. A sensitive one is masked
 * like a password (with a show toggle), and when it has a tax ID format it
 * brings up the number pad and inserts the dashes as the signer types.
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
        data-fid={field.id}
        value={value}
        onChange={(e) => onText(formatSensitiveInput(e.target.value, format))}
        placeholder={placeholder}
        aria-label={isSensitive ? sensitiveFormatLabel(format) : undefined}
        aria-invalid={invalid || undefined}
        type={isSensitive && !isShown ? "password" : "text"}
        inputMode={format ? "numeric" : undefined}
        autoComplete={isSensitive ? "off" : undefined}
        style={{
          color: field.color || DEFAULT_INK,
          // sized to the box like the stamp, so a short box never clips
          fontSize: `${textFontSizeCqh(field.height)}cqh`,
        }}
        className="size-full min-w-0 border-0 bg-transparent px-1 py-0 leading-none"
      />
      {isSensitive && (
        <button
          type="button"
          aria-label={isShown ? "Hide value" : "Show value"}
          aria-pressed={isShown}
          onClick={() => setIsShown((v) => !v)}
          className="flex h-full shrink-0 items-center px-1 text-muted-foreground hover:text-foreground"
        >
          {isShown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      )}
    </div>
  );
};

export default SignerTextField;
