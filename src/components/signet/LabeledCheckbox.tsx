import {
  CheckboxControl,
  CheckboxHiddenInput,
  CheckboxIndicator,
  CheckboxLabel,
  CheckboxRoot,
} from "@omnidotdev/thornberry/checkbox";
import { Check } from "lucide-react";

import cn from "@/lib/utils";

import type { ReactNode } from "react";

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  /** a sentence-long label (a consent): top-aligned, wrapping, in muted text */
  long?: boolean;
  disabled?: boolean;
  className?: string;
};

/**
 * The thornberry checkbox with its label, the whole row clickable with a
 * pointer cursor. Signet's app forms use this in place of a native checkbox
 */
const LabeledCheckbox = ({
  checked,
  onChange,
  label,
  long = false,
  disabled,
  className,
}: Props) => (
  <CheckboxRoot
    checked={checked}
    onCheckedChange={(e) => onChange(e.checked === true)}
    disabled={disabled}
    className={cn(
      "cursor-pointer data-disabled:cursor-not-allowed",
      long && "items-start",
      className,
    )}
  >
    <CheckboxHiddenInput />
    <CheckboxControl className={cn("size-4", long && "mt-0.5")}>
      <CheckboxIndicator>
        <Check className="size-3" />
      </CheckboxIndicator>
    </CheckboxControl>
    <CheckboxLabel
      className={cn(
        "cursor-pointer font-normal",
        long ? "text-muted-foreground" : "text-sm",
      )}
    >
      {label}
    </CheckboxLabel>
  </CheckboxRoot>
);

export default LabeledCheckbox;
