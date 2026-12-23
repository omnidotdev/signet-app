import { Format } from "@ark-ui/react";
import { workspacesUrl } from "@omnidotdev/providers/react";
import { Button } from "@omnidotdev/thornberry/button";
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardRoot,
  CardTitle,
} from "@omnidotdev/thornberry/card";
import {
  WorkspaceMenu,
  toWorkspaceOption,
} from "@omnidotdev/thornberry/workspace-switcher";
import {
  useNavigate,
  useRouteContext,
  useSearch,
} from "@tanstack/react-router";
import { CheckIcon, PlusIcon } from "lucide-react";

import authClient from "@/lib/auth/authClient";
import useHubLoginHint from "@/lib/auth/useHubLoginHint";
import { resolveBaseUrl, upgradePlanUrl } from "@/lib/billing/hubLinks";
import { ACCOUNT_URL, BASE_URL } from "@/lib/config/env.config";
import { capitalizeFirstLetter } from "@/lib/util";
import cn from "@/lib/utils";

import type { Price, Subscription } from "@omnidotdev/providers";
import type { OrganizationClaim } from "@omnidotdev/providers/auth";

export type { Price };

interface Props {
  price: Price;
  organizations?: OrganizationClaim[];
  orgSubscriptions?: Record<string, Subscription | null>;
}

const TIER_ORDER = ["free", "pro", "team"] as const;

const getTierIndex = (t: string | null): number =>
  TIER_ORDER.indexOf((t ?? "free") as (typeof TIER_ORDER)[number]);

/**
 * Price card. A paid plan is bought on the Omni account hub, the one place
 * Omni plans are sold: picking a workspace opens the hub's confirm step for
 * that plan and workspace, which runs checkout and returns here
 */
const PriceCard = ({
  price,
  organizations: orgsProp = [],
  orgSubscriptions = {},
}: Props) => {
  const { auth } = useRouteContext({ strict: false });
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { tier?: string };

  const tier = (price.metadata?.tier as string) ?? "free";
  const isTeamTier = tier === "team";
  const isFreeTier = tier === "free";

  // Helper to get tier from subscription
  const getOrgTier = (orgId: string): string => {
    const subscription = orgSubscriptions[orgId];
    if (!subscription) return "free";
    const productName = subscription.product?.name?.toLowerCase() ?? "";
    if (productName.includes("team")) return "team";
    if (productName.includes("pro")) return "pro";
    return "free";
  };

  // Offer every workspace, upgradeable ones first; one already on this tier or
  // higher shows its plan and cannot be picked
  const allOrgs = orgsProp;
  const canUpgrade = (org: OrganizationClaim) =>
    getTierIndex(getOrgTier(org.id)) < getTierIndex(tier);
  const workspaceOptions = [
    ...allOrgs.filter(canUpgrade).map((org) =>
      toWorkspaceOption(org, {
        status: { label: "Upgrade", tone: "brand" },
      }),
    ),
    ...allOrgs
      .filter((org) => !canUpgrade(org))
      .map((org) => {
        const orgTier = getOrgTier(org.id);

        return toWorkspaceOption(org, {
          status: {
            label:
              orgTier === tier
                ? "Current plan"
                : capitalizeFirstLetter(orgTier),
          },
          disabled: true,
        });
      }),
  ];

  // Auto-open dropdown when URL has ?tier matching this card (post-sign-in)
  const shouldAutoOpen = search.tier === tier && !!auth;

  const interval = price.recurring?.interval === "year" ? "year" : "month";

  // Hub links open the hub as the account Signet is signed in as
  const loginHint = useHubLoginHint();

  // The account hub's confirm step for this plan, for a workspace or (none
  // given) letting the hub ask. Built on click, so the return resolves to this
  // origin in the browser
  const planUrl = (workspaceSlug?: string) =>
    upgradePlanUrl(ACCOUNT_URL, resolveBaseUrl(BASE_URL), {
      plan: tier,
      interval,
      workspaceSlug,
      loginHint,
    });

  // Picking a workspace opens the hub's confirm step for it
  const handleWorkspaceSelect = (workspaceId: string) => {
    const href = planUrl(allOrgs.find((org) => org.id === workspaceId)?.slug);

    if (href) window.location.assign(href);
  };

  // A new workspace is created on the account hub's workspaces console, the
  // one place workspaces are made
  const newWorkspaceHref = workspacesUrl(ACCOUNT_URL, { loginHint });

  const handleClick = () => {
    if (!auth) {
      authClient.signIn.social({
        provider: "omni",
        callbackURL: `/pricing?tier=${tier}`,
        disableRedirect: false,
      });
      return;
    }

    // Free tier: navigate to workspaces
    if (isFreeTier) {
      if (!allOrgs.length) {
        navigate({ to: "/organizations" });
      } else {
        navigate({
          to: "/@{$workspaceSlug}",
          params: { workspaceSlug: allOrgs[0].slug },
        });
      }
      return;
    }

    // Paid tier without orgs: the hub explains a plan needs a workspace
    if (!allOrgs.length) {
      const href = planUrl();
      if (href) window.location.assign(href);
      return;
    }

    // Has orgs: dropdown handles the rest
  };

  // Show dropdown if authenticated, has orgs, paid tier
  const showDropdown = !!auth && !isFreeTier && !!allOrgs.length;

  const buttonContent = isFreeTier
    ? "Get Started"
    : `Continue with ${capitalizeFirstLetter(tier)}`;

  return (
    <CardRoot
      key={price?.id}
      className={cn(
        "relative flex flex-1 flex-col border-2",
        isTeamTier &&
          "border-primary-700 bg-primary-50 shadow-primary/20 dark:border-primary dark:bg-primary-1000",
      )}
    >
      {isTeamTier && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="rounded-full bg-primary-700 px-3 py-1 font-medium text-primary-foreground text-sm dark:bg-primary">
            Recommended
          </span>
        </div>
      )}

      <CardHeader
        className={cn(
          "mb-4 rounded-xl rounded-b-none bg-muted pb-8 text-center",
          isTeamTier && "bg-primary-400/10 dark:bg-primary-950/80",
        )}
      >
        <CardTitle className="font-bold text-2xl">
          {capitalizeFirstLetter(tier)}
        </CardTitle>
        <CardDescription className="mt-2 text-muted-foreground">
          {price.product?.description}
        </CardDescription>
      </CardHeader>

      <CardContent className="pb-8 text-center">
        <div className="mb-8">
          <div className="flex items-baseline justify-center font-bold text-4xl">
            <Format.Number
              value={(price.unit_amount ?? 0) / 100}
              style="currency"
              notation="compact"
              currency="USD"
            />
            <span className="ml-1 font-medium text-lg text-muted-foreground">
              {price.recurring && !isFreeTier && `/${price.recurring.interval}`}
            </span>
          </div>
        </div>

        <ul className="space-y-4 text-left">
          {price.product?.marketing_features.map((feature) => (
            <li key={feature.name} className="flex items-start gap-3">
              <div className="rounded-full bg-green-100 p-1 dark:bg-green-900">
                <CheckIcon
                  size={14}
                  className="text-green-600 dark:text-green-400"
                />
              </div>

              <span className="text-foreground leading-6">{feature.name}</span>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter className="mt-auto pt-8">
        {showDropdown ? (
          <WorkspaceMenu
            workspaces={workspaceOptions}
            onSelect={handleWorkspaceSelect}
            groupLabel="Your workspaces"
            defaultOpen={shouldAutoOpen}
            actions={
              newWorkspaceHref
                ? [
                    {
                      id: "create-new",
                      label: "New workspace",
                      icon: <PlusIcon className="size-4" />,
                      href: newWorkspaceHref,
                    },
                  ]
                : []
            }
          >
            <Button
              variant={isTeamTier ? undefined : "outline"}
              size="lg"
              className="w-full font-semibold"
            >
              {buttonContent}
            </Button>
          </WorkspaceMenu>
        ) : (
          <Button
            variant={isTeamTier ? undefined : "outline"}
            size="lg"
            className="w-full font-semibold"
            onClick={handleClick}
          >
            {buttonContent}
          </Button>
        )}
      </CardFooter>
    </CardRoot>
  );
};

export default PriceCard;
