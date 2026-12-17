import { describe, expect, it } from "bun:test";

import {
  formatSensitiveInput,
  invalidSensitiveFields,
  isValidSensitiveValue,
  sensitiveFormatLabel,
} from "./sensitiveFormat";

describe("formatSensitiveInput", () => {
  it("inserts SSN dashes as the signer types", () => {
    expect(formatSensitiveInput("123", "ssn")).toBe("123");
    expect(formatSensitiveInput("1234", "ssn")).toBe("123-4");
    expect(formatSensitiveInput("12345", "ssn")).toBe("123-45");
    expect(formatSensitiveInput("123456789", "ssn")).toBe("123-45-6789");
  });

  it("inserts the EIN dash after two digits", () => {
    expect(formatSensitiveInput("12", "ein")).toBe("12");
    expect(formatSensitiveInput("123", "ein")).toBe("12-3");
    expect(formatSensitiveInput("123456789", "ein")).toBe("12-3456789");
  });

  it("drops anything that is not a digit and caps at nine digits", () => {
    expect(formatSensitiveInput("12a3-45 678999", "ssn")).toBe("123-45-6789");
    expect(formatSensitiveInput("12-34567890", "ein")).toBe("12-3456789");
  });

  it("leaves a value with no format untouched", () => {
    expect(formatSensitiveInput("A1 b2", null)).toBe("A1 b2");
  });
});

describe("isValidSensitiveValue", () => {
  it("accepts a full SSN with or without dashes", () => {
    expect(isValidSensitiveValue("123-45-6789", "ssn")).toBe(true);
    expect(isValidSensitiveValue("123456789", "ssn")).toBe(true);
    expect(isValidSensitiveValue("123-45-678", "ssn")).toBe(false);
    expect(isValidSensitiveValue("12-3456789", "ssn")).toBe(false);
  });

  it("accepts a full EIN with or without the dash", () => {
    expect(isValidSensitiveValue("12-3456789", "ein")).toBe(true);
    expect(isValidSensitiveValue("123456789", "ein")).toBe(true);
    expect(isValidSensitiveValue("12-345678", "ein")).toBe(false);
    expect(isValidSensitiveValue("123-45-6789", "ein")).toBe(false);
  });

  it("refuses SSNs that are never issued", () => {
    for (const ssn of [
      "000-12-3456",
      "666-12-3456",
      "900-12-3456",
      "123-00-4567",
      "123-45-0000",
    ]) {
      expect(isValidSensitiveValue(ssn, "ssn")).toBe(false);
    }
  });

  it("refuses an EIN that starts with 00", () => {
    expect(isValidSensitiveValue("00-1234567", "ein")).toBe(false);
    expect(isValidSensitiveValue("01-1234567", "ein")).toBe(true);
  });

  it("accepts anything when there is no format", () => {
    expect(isValidSensitiveValue("whatever", null)).toBe(true);
  });
});

describe("invalidSensitiveFields", () => {
  const fields = [
    { id: "ssn", type: "text", sensitive: true, format: "ssn" as const },
    { id: "ein", type: "text", sensitive: true, format: "ein" as const },
    { id: "plain", type: "text", sensitive: false, format: null },
  ];

  it("lists filled sensitive fields whose value does not match the format", () => {
    expect(
      invalidSensitiveFields(fields, {
        ssn: "123-45",
        ein: "12-3456789",
        plain: "12",
      }),
    ).toEqual(["ssn"]);
  });

  it("skips empty fields, which the required check handles", () => {
    expect(invalidSensitiveFields(fields, { ssn: "", ein: "  " })).toEqual([]);
  });
});

describe("sensitiveFormatLabel", () => {
  it("names each format", () => {
    expect(sensitiveFormatLabel("ssn")).toBe("SSN");
    expect(sensitiveFormatLabel("ein")).toBe("EIN");
    expect(sensitiveFormatLabel(null)).toBe("Sensitive");
  });
});
