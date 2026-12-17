import { NativeSelect } from "@omnidotdev/thornberry/native-select";

import type { SensitiveFormat } from "@/lib/signet/sensitiveFormat";

/** The settings of a text field this control edits */
type TextFieldSettings = {
  sensitive?: boolean;
  format?: SensitiveFormat | null;
  groupId?: string | null;
};

const FORMAT_OPTIONS: { value: "" | SensitiveFormat; label: string }[] = [
  { value: "", label: "None" },
  { value: "ssn", label: "SSN" },
  { value: "ein", label: "EIN" },
];

/**
 * Field editor controls for a text field: mark it sensitive (for a tax ID such
 * as an SSN or EIN) with an optional format the signer's input must match, and
 * group it with other required text fields so the signer fills one of them.
 */
const TextFieldOptions = ({
  field,
  onChange,
}: {
  field: TextFieldSettings;
  onChange: (patch: TextFieldSettings) => void;
}) => {
  const sensitive = Boolean(field.sensitive);
  return (
    <>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={sensitive}
          onChange={(e) =>
            onChange(
              e.target.checked
                ? { sensitive: true }
                : { sensitive: false, format: null },
            )
          }
        />
        <span className="text-muted-foreground">Sensitive</span>
      </label>
      {sensitive && (
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Format</span>
          <NativeSelect
            aria-label="Format"
            value={field.format ?? ""}
            onChange={(e) =>
              onChange({
                format: (e.target.value || null) as SensitiveFormat | null,
              })
            }
          >
            {FORMAT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </NativeSelect>
        </label>
      )}
      <label
        className="flex items-center gap-2 text-sm"
        title="Required text fields in the same group are either/or: the signer fills one of them"
      >
        <span className="text-muted-foreground">Group</span>
        <input
          className="input h-9 w-28 py-1"
          value={field.groupId ?? ""}
          onChange={(e) => onChange({ groupId: e.target.value || null })}
          placeholder="None"
        />
      </label>
      {sensitive && (
        <p className="max-w-56 text-muted-foreground text-xs">
          The value is encrypted, shown masked, and never emailed.
        </p>
      )}
    </>
  );
};

export default TextFieldOptions;
