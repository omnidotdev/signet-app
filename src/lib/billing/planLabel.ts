import type { EntitlementValue } from "@omnidotdev/providers";

/** How a workspace's Signet plan reads on its billing page */
export interface PlanLabel {
  name: string;
  description: string;
  /** A paid tier granted without a subscription (a comp) */
  complimentary: boolean;
  /** Any paid tier, subscribed or granted */
  paid: boolean;
}

/** The free plan, worded as the pricing page's free card */
const FREE_PLAN: PlanLabel = {
  name: "Free",
  description: "Everything you need to sign and send documents.",
  complimentary: false,
  paid: false,
};

const capitalize = (value: string) =>
  `${value.charAt(0).toUpperCase()}${value.slice(1)}`;

/**
 * The plan a workspace is on: its subscription when it has one, else the tier
 * its entitlements grant (a comp has a tier but no subscription), else Free
 */
export const planLabel = ({
  subscriptionName,
  subscriptionDescription,
  tier,
}: {
  subscriptionName?: string | null;
  subscriptionDescription?: string | null;
  /** The raw `tier` entitlement value, which is a string when present */
  tier?: EntitlementValue;
}): PlanLabel => {
  if (subscriptionName) {
    return {
      name: subscriptionName,
      description: subscriptionDescription ?? "",
      complimentary: false,
      paid: true,
    };
  }

  if (typeof tier === "string" && tier !== "" && tier !== "free") {
    return {
      name: capitalize(tier),
      description: "Complimentary plan for this workspace.",
      complimentary: true,
      paid: true,
    };
  }

  return FREE_PLAN;
};
