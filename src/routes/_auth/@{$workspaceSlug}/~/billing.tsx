import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";

import { ManageSubscription } from "@/components/profile";
import { hasPaidPlans } from "@/lib/billing/paidPlans";
import { planLabel } from "@/lib/billing/planLabel";
import { useCurrentWorkspace } from "@/lib/context";
import { getEntitlements } from "@/server/functions/entitlements";
import { getPrices } from "@/server/functions/prices";
import { getSubscription } from "@/server/functions/subscriptions";

export const Route = createFileRoute("/_auth/@{$workspaceSlug}/~/billing")({
  component: WorkspaceBillingPage,
});

/**
 * Workspace billing page: the plan the workspace is on, read from its live
 * subscription and the tier its entitlements grant. Buying, changing, and
 * canceling the plan happen on the Omni account hub, which returns here
 */
function WorkspaceBillingPage() {
  const org = useCurrentWorkspace();

  const subscription = useQuery({
    queryKey: ["signet", "subscription", org.id],
    queryFn: () =>
      getSubscription({ data: { organizationId: org.id } }).catch(() => null),
  });

  // The tier the workspace's entitlements grant, so a plan granted without a
  // subscription (a comp) shows as that plan rather than Free
  const entitlements = useQuery({
    queryKey: ["signet", "entitlements", org.id],
    queryFn: () =>
      getEntitlements({
        data: {
          entityType: "organization",
          entityId: org.id,
          productId: "signet",
        },
      }).catch(() => null),
  });

  // The same price list the pricing page reads decides whether there is a
  // paid plan to upgrade to
  const prices = useQuery({
    queryKey: ["signet", "prices"],
    queryFn: () => getPrices().catch(() => []),
  });

  const isPlanLoading = subscription.isPending || entitlements.isPending;

  const plan = planLabel({
    subscriptionName: subscription.data?.product?.name,
    subscriptionDescription: subscription.data?.product?.description,
    tier: entitlements.data?.entitlements?.find((e) => e.featureKey === "tier")
      ?.value,
  });

  const canUpgrade = !plan.paid && hasPaidPlans(prices.data ?? []);

  return (
    <div className="container mx-auto py-8">
      <h1 className="mb-6 font-bold text-2xl">Billing</h1>

      <section className="rounded-lg border p-6" aria-busy={isPlanLoading}>
        <h2 className="mb-4 font-semibold text-lg">Current Plan</h2>
        {isPlanLoading ? (
          <div>
            <span className="sr-only">Loading plan</span>
            <div className="h-8 w-32 animate-pulse rounded bg-muted" />
            <div className="mt-2 h-4 w-64 animate-pulse rounded bg-muted" />
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-bold text-2xl">{plan.name}</p>
              {plan.description && (
                <p className="text-muted-foreground text-sm">
                  {plan.description}
                </p>
              )}
            </div>
            {subscription.data ? (
              <ManageSubscription workspaceSlug={org.slug} />
            ) : (
              canUpgrade && (
                <Link
                  to="/pricing"
                  className="rounded-lg bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90"
                >
                  Upgrade Plan
                </Link>
              )
            )}
          </div>
        )}
      </section>
    </div>
  );
}
