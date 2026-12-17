import { describe, expect, test } from "bun:test";

import {
  countOutstanding,
  eitherOrHint,
  eitherOrIncomplete,
  guidePlacement,
  guideTargetField,
  isEitherOrMember,
  isFieldIncomplete,
  isTourField,
} from "./fieldCompletion";

const ctx = (
  over: Partial<{ textValue: string; hasSignature: boolean }> = {},
) => ({
  textValue: "",
  hasSignature: false,
  ...over,
});

describe("isFieldIncomplete", () => {
  test("signature/initials need an adopted signature", () => {
    expect(isFieldIncomplete({ type: "signature" }, ctx())).toBe(true);
    expect(
      isFieldIncomplete({ type: "signature" }, ctx({ hasSignature: true })),
    ).toBe(false);
    expect(
      isFieldIncomplete({ type: "initials" }, ctx({ hasSignature: true })),
    ).toBe(false);
  });

  test("text/dropdown/radio need a non-empty value", () => {
    for (const type of ["text", "dropdown", "radio"]) {
      expect(isFieldIncomplete({ type }, ctx())).toBe(true);
      expect(isFieldIncomplete({ type }, ctx({ textValue: "  " }))).toBe(true);
      expect(isFieldIncomplete({ type }, ctx({ textValue: "x" }))).toBe(false);
    }
  });

  test("a checkbox must be ticked", () => {
    expect(isFieldIncomplete({ type: "checkbox" }, ctx())).toBe(true);
    expect(
      isFieldIncomplete({ type: "checkbox" }, ctx({ textValue: "true" })),
    ).toBe(false);
  });

  test("a date fills itself", () => {
    expect(isFieldIncomplete({ type: "date" }, ctx())).toBe(false);
  });
});

describe("isTourField", () => {
  test("required non-date fields are in the tour", () => {
    expect(isTourField({ id: "1", type: "signature", required: true })).toBe(
      true,
    );
    expect(isTourField({ id: "2", type: "text" })).toBe(true); // required defaults true
  });

  test("optional and date fields are excluded", () => {
    expect(isTourField({ id: "3", type: "checkbox", required: false })).toBe(
      false,
    );
    expect(isTourField({ id: "4", type: "date", required: true })).toBe(false);
  });
});

describe("guideTargetField", () => {
  const sig = { id: "sig", type: "signature" };
  const txt = { id: "txt", type: "text" };

  test("points at the first field that still needs input", () => {
    const incomplete = (f: { id: string }) => f.id === "txt";
    expect(guideTargetField([sig, txt], incomplete)).toBe(txt);
  });

  test("falls back to the signature when nothing is outstanding (the pre-filled-name case)", () => {
    // a pre-filled signature makes every field "complete", so without the
    // fallback the guide would vanish and never prompt a scroll to the signature
    const nothingIncomplete = () => false;
    expect(guideTargetField([sig, txt], nothingIncomplete)).toBe(sig);
  });

  test("keeps pointing at the signature so the guide returns if the signer scrolls away", () => {
    // the target is persistent: visibility is decided by whether it is on
    // screen, not latched off once seen, so scrolling away from the signature
    // brings the guide back to lead the signer down to it again
    const nothingIncomplete = () => false;
    expect(guideTargetField([sig, txt], nothingIncomplete)).toBe(sig);
  });

  test("returns null when there is no signature to review", () => {
    const nothingIncomplete = () => false;
    expect(guideTargetField([txt], nothingIncomplete)).toBeNull();
  });
});

describe("guidePlacement", () => {
  const viewport = { top: 130, bottom: 820 };

  test("hides while the target field is in view", () => {
    expect(guidePlacement({ top: 480, bottom: 495 }, viewport).show).toBe(
      false,
    );
  });

  test("points down to a field below the fold", () => {
    expect(guidePlacement({ top: 1400, bottom: 1415 }, viewport)).toEqual({
      show: true,
      dir: "down",
    });
  });

  test("points up to a field scrolled past", () => {
    expect(guidePlacement({ top: -300, bottom: -285 }, viewport)).toEqual({
      show: true,
      dir: "up",
    });
  });

  test("a field under the sticky toolbar or behind the guide counts as off screen", () => {
    expect(guidePlacement({ top: 100, bottom: 115 }, viewport)).toEqual({
      show: true,
      dir: "up",
    });
    expect(guidePlacement({ top: 810, bottom: 825 }, viewport)).toEqual({
      show: true,
      dir: "down",
    });
  });
});

describe("either/or text groups", () => {
  const ssn = { id: "ssn", type: "text", required: true, groupId: "tin" };
  const ein = { id: "ein", type: "text", required: true, groupId: "tin" };
  const name = { id: "name", type: "text", required: true };
  const fields = [ssn, ein, name];
  const byValues =
    (values: Record<string, string>) => (f: { id: string; type: string }) =>
      isFieldIncomplete(f, {
        textValue: values[f.id] ?? "",
        hasSignature: false,
      });

  test("only required text fields and checkboxes with a group are either/or", () => {
    expect(isEitherOrMember(ssn)).toBe(true);
    expect(isEitherOrMember(name)).toBe(false);
    expect(
      isEitherOrMember({
        type: "checkbox",
        required: true,
        groupId: "w9-3a",
      }),
    ).toBe(true);
    expect(isEitherOrMember({ type: "radio", groupId: "tin" })).toBe(false);
    expect(
      isEitherOrMember({
        type: "text",
        required: false,
        groupId: "tin",
      }),
    ).toBe(false);
  });

  test("an empty group leaves every member incomplete", () => {
    const incomplete = eitherOrIncomplete(fields, byValues({}));
    expect(incomplete(ssn)).toBe(true);
    expect(incomplete(ein)).toBe(true);
  });

  test("filling any one member satisfies the whole group", () => {
    const incomplete = eitherOrIncomplete(
      fields,
      byValues({ ein: "12-3456789" }),
    );
    expect(incomplete(ssn)).toBe(false);
    expect(incomplete(ein)).toBe(false);
    expect(incomplete(name)).toBe(true);
  });

  test("an unfilled group counts as one outstanding item", () => {
    const incomplete = eitherOrIncomplete(fields, byValues({}));
    expect(countOutstanding(fields, incomplete)).toBe(2);
    const filled = eitherOrIncomplete(
      fields,
      byValues({ ssn: "1", name: "A" }),
    );
    expect(countOutstanding(fields, filled)).toBe(0);
  });
});

describe("either/or checkbox groups", () => {
  const llc = { id: "llc", type: "checkbox", required: true, groupId: "w9-3a" };
  const corp = {
    id: "corp",
    type: "checkbox",
    required: true,
    groupId: "w9-3a",
  };
  const fields = [llc, corp];

  test("ticking any one checkbox satisfies the group", () => {
    const values: Record<string, string> = { corp: "true" };
    const incomplete = eitherOrIncomplete(fields, (f) =>
      isFieldIncomplete(f, {
        textValue: values[f.id] ?? "",
        hasSignature: false,
      }),
    );
    expect(incomplete(llc)).toBe(false);
    expect(countOutstanding(fields, incomplete)).toBe(0);
  });

  test("each kind of group asks in its own words", () => {
    expect(eitherOrHint(llc)).toBe("Choose one");
    expect(eitherOrHint({ type: "text" })).toBe("Fill one of these");
  });
});
