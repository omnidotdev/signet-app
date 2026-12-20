/** The tax ID shapes a sensitive text field can enforce */
export type SensitiveFormat = "ssn" | "ein";

/** Digit-group lengths for each format, joined by dashes */
const GROUPS: Record<SensitiveFormat, number[]> = {
  ssn: [3, 2, 4],
  ein: [2, 7],
};

const PATTERN: Record<SensitiveFormat, RegExp> = {
  ssn: /^\d{3}-?\d{2}-?\d{4}$/,
  ein: /^\d{2}-?\d{7}$/,
};

const LABEL: Record<SensitiveFormat, string> = { ssn: "SSN", ein: "EIN" };

/** An example of each format, used as an input placeholder and in hints */
export const SENSITIVE_FORMAT_EXAMPLE: Record<SensitiveFormat, string> = {
  ssn: "123-45-6789",
  ein: "12-3456789",
};

/**
 * How many boxes a tax ID fills on the form: one per digit plus one per dash,
 * the way the W-9 prints its SSN and EIN rows. The signed PDF centers each
 * character in its box, and the signing page mirrors that
 */
export const sensitiveCellCount = (format: SensitiveFormat): number =>
  SENSITIVE_FORMAT_EXAMPLE[format].length;

/** Short label for a sensitive field's format, "Sensitive" when it has none */
export const sensitiveFormatLabel = (
  format: SensitiveFormat | null | undefined,
): string => (format ? LABEL[format] : "Sensitive");

/**
 * Reshape what the signer typed into the format's dashed form as they type:
 * keep only digits, cap at the format's length, and insert dashes between the
 * groups. A field with no format is returned untouched.
 */
export const formatSensitiveInput = (
  raw: string,
  format: SensitiveFormat | null | undefined,
): string => {
  if (!format) return raw;
  const groups = GROUPS[format];
  const max = groups.reduce((a, b) => a + b, 0);
  const digits = raw.replace(/\D/g, "").slice(0, max);
  const parts: string[] = [];
  let at = 0;
  for (const len of groups) {
    if (at >= digits.length) break;
    parts.push(digits.slice(at, at + len));
    at += len;
  }
  return parts.join("-");
};

/**
 * Whether a value matches its format. Dashes are optional, as the API accepts
 * either and normalizes to the dashed form. Mirrors the API's checks: an SSN
 * never has area 000, 666, or 9xx, group 00, or serial 0000, and an EIN never
 * starts with 00. A field with no format accepts anything.
 */
export const isValidSensitiveValue = (
  value: string,
  format: SensitiveFormat | null | undefined,
): boolean => {
  if (!format) return true;
  const trimmed = value.trim();
  if (!PATTERN[format].test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "");
  if (format === "ein") return !digits.startsWith("00");
  const area = digits.slice(0, 3);
  return (
    area !== "000" &&
    area !== "666" &&
    !area.startsWith("9") &&
    digits.slice(3, 5) !== "00" &&
    digits.slice(5) !== "0000"
  );
};

/**
 * Ids of filled sensitive fields whose value does not match their format.
 * Empty fields are left to the required-field check.
 */
export const invalidSensitiveFields = (
  fields: {
    id: string;
    type: string;
    sensitive?: boolean;
    format?: SensitiveFormat | null;
  }[],
  values: Record<string, string>,
): string[] =>
  fields
    .filter((f) => {
      if (f.type !== "text" || !f.sensitive || !f.format) return false;
      const value = (values[f.id] ?? "").trim();
      return value !== "" && !isValidSensitiveValue(value, f.format);
    })
    .map((f) => f.id);
