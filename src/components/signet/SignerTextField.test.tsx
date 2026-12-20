import { afterEach, describe, expect, mock, test } from "bun:test";

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";

import SignerTextField from "./SignerTextField";

import type { SensitiveFormat } from "@/lib/signet/sensitiveFormat";

afterEach(cleanup);

/** Hold the value like SignerFill does, so typing round-trips */
const Harness = ({
  sensitive = false,
  format = null,
  invalid = false,
  fillOneHint = false,
  onText,
}: {
  sensitive?: boolean;
  format?: SensitiveFormat | null;
  invalid?: boolean;
  fillOneHint?: boolean;
  onText?: (v: string) => void;
}) => {
  const [value, setValue] = useState("");
  return (
    <SignerTextField
      field={{ id: "f1", height: 32, sensitive, format }}
      style={{}}
      ring=""
      value={value}
      invalid={invalid}
      fillOneHint={fillOneHint}
      onText={(v) => {
        onText?.(v);
        setValue(v);
      }}
    />
  );
};

const input = () =>
  document.querySelector<HTMLInputElement>(
    '[data-fid="f1"]',
  ) as HTMLInputElement;

describe("SignerTextField", () => {
  test("a plain text field is an ordinary input", () => {
    render(<Harness />);
    expect(input().type).toBe("text");
    expect(input().placeholder).toBe("Text");
    expect(screen.queryByRole("button", { name: "Show value" }) === null).toBe(
      true,
    );
  });

  test("a sensitive SSN field is masked, numeric, and dashes itself", () => {
    const onText = mock();
    render(<Harness sensitive format="ssn" onText={onText} />);
    expect(input().type).toBe("password");
    expect(input().inputMode).toBe("numeric");
    expect(input().autocomplete).toBe("off");
    expect(input().placeholder).toBe("123-45-6789");

    fireEvent.change(input(), { target: { value: "123456789" } });
    expect(onText).toHaveBeenLastCalledWith("123-45-6789");
    expect(input().value).toBe("123-45-6789");
  });

  test("a tax ID shows one character per box, masked until shown", () => {
    render(<Harness sensitive format="ssn" />);
    fireEvent.change(input(), { target: { value: "12345" } });
    const cells = () =>
      [...screen.getByTestId("tax-id-cells").children].map(
        (c) => c.textContent,
      );
    // 11 boxes: 3 digits, a dash, 2 digits, a dash, 4 digits
    expect(cells()).toEqual(["•", "•", "•", "-", "•", "•", "", "", "", "", ""]);
    fireEvent.click(screen.getByRole("button", { name: "Show value" }));
    expect(cells()).toEqual(["1", "2", "3", "-", "4", "5", "", "", "", "", ""]);
  });

  test("an EIN fills its 10 boxes", () => {
    render(<Harness sensitive format="ein" />);
    fireEvent.change(input(), { target: { value: "123456789" } });
    expect(screen.getByTestId("tax-id-cells").children.length).toBe(10);
  });

  test("an empty tax ID shows its placeholder and no boxes", () => {
    render(<Harness sensitive format="ssn" />);
    expect(screen.queryByTestId("tax-id-cells") === null).toBe(true);
  });

  test("an EIN field inserts its single dash", () => {
    render(<Harness sensitive format="ein" />);
    fireEvent.change(input(), { target: { value: "123456789" } });
    expect(input().value).toBe("12-3456789");
  });

  test("the show toggle reveals and re-masks the value", () => {
    render(<Harness sensitive format="ssn" />);
    fireEvent.click(screen.getByRole("button", { name: "Show value" }));
    expect(input().type).toBe("text");
    fireEvent.click(screen.getByRole("button", { name: "Hide value" }));
    expect(input().type).toBe("password");
  });

  test("a sensitive field with no format takes any text, still masked", () => {
    render(<Harness sensitive />);
    expect(input().type).toBe("password");
    expect(input().inputMode).toBe("");
    fireEvent.change(input(), { target: { value: "A-1 b" } });
    expect(input().value).toBe("A-1 b");
  });

  test("an invalid value is flagged for assistive tech", () => {
    render(<Harness sensitive format="ssn" invalid />);
    expect(input().getAttribute("aria-invalid")).toBe("true");
  });

  test("a member of an unfilled either/or group asks to fill one of these", () => {
    render(<Harness sensitive format="ssn" fillOneHint />);
    expect(input().placeholder).toBe("Fill one of these");
  });
});
