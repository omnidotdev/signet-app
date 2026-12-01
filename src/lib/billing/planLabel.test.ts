import { describe, expect, test } from "bun:test";

import { planLabel } from "./planLabel";

describe("planLabel", () => {
  test("names the subscribed plan", () => {
    const plan = planLabel({
      subscriptionName: "Signet Pro",
      subscriptionDescription: "For growing teams",
      tier: "pro",
    });

    expect(plan).toEqual({
      name: "Signet Pro",
      description: "For growing teams",
      complimentary: false,
      paid: true,
    });
  });

  test("reads a granted tier without a subscription as complimentary", () => {
    const plan = planLabel({ subscriptionName: null, tier: "team" });

    expect(plan.name).toBe("Team");
    expect(plan.complimentary).toBe(true);
    expect(plan.paid).toBe(true);
  });

  test("falls back to Free without a subscription or paid tier", () => {
    expect(planLabel({}).name).toBe("Free");
    expect(planLabel({ tier: "free" }).paid).toBe(false);
  });

  test("ignores a non-string tier value", () => {
    expect(planLabel({ tier: 1 }).name).toBe("Free");
    expect(planLabel({ tier: null }).name).toBe("Free");
  });
});
