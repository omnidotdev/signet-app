import { createLowercaseRedirect } from "@omnidotdev/providers/seo";
import { useQuery } from "@tanstack/react-query";
import {
  Link,
  Outlet,
  createFileRoute,
  redirect,
} from "@tanstack/react-router";
import { useEffect } from "react";

import { NotFoundState, notFoundActionClassName } from "@/components/layout";
import {
  CurrentWorkspaceProvider,
  ResourceProvider,
  useWorkspace,
} from "@/lib/context";
import { getOrganizationBySlug } from "@/server/functions/organizations";

import type { Workspace } from "@/lib/context";

// `/@Acme` moves to `/@acme` for good: handles are stored lowercase. Only the
// handle segment changes, resource slugs and everything after keep their case
const toLowercase = createLowercaseRedirect({ redirect });

export const Route = createFileRoute("/_auth/@{$workspaceSlug}")({
  beforeLoad: async (ctx) => {
    toLowercase(ctx);
    return { workspaceSlug: ctx.params.workspaceSlug };
  },
  component: WorkspaceLayout,
});

/**
 * Workspace layout.
 * Wraps all routes under the workspace handle (`/@{$workspaceSlug}/`). An org is
 * 1:1 with a workspace, so the `@handle` IS the workspace, one level deep.
 * Pages under it render only once the workspace resolves, and read it through
 * `useCurrentWorkspace`
 */
function WorkspaceLayout() {
  const { workspaceSlug } = Route.useParams();
  const { workspaces, activeWorkspace, setActiveWorkspace } = useWorkspace();

  const claimOrg = workspaces.find((o) => o.slug === workspaceSlug);

  // A just-created workspace is not yet in the JWT claims (the org list is
  // hydrated from a short-lived cache), so fall back to a live Gatekeeper lookup
  // until claims catch up. Skipped once the workspace is present in claims.
  const { data: fallbackOrg, isLoading: isResolvingFallback } = useQuery({
    queryKey: ["organization-fallback", workspaceSlug],
    queryFn: () => getOrganizationBySlug({ data: { slug: workspaceSlug } }),
    enabled: !claimOrg,
  });

  // The lookup answers an unknown slug with an empty body, so only a result
  // carrying an id and slug is a workspace
  const org: Workspace | undefined =
    claimOrg ??
    (fallbackOrg?.id && fallbackOrg.slug
      ? {
          id: fallbackOrg.id,
          slug: fallbackOrg.slug,
          name: fallbackOrg.name ?? "",
          logo: fallbackOrg.logo,
          type: fallbackOrg.type === "personal" ? "personal" : "team",
          roles: [],
          teams: [],
        }
      : undefined);

  useEffect(() => {
    if (claimOrg && activeWorkspace?.id !== claimOrg.id) {
      setActiveWorkspace(claimOrg.id);
    }
  }, [claimOrg, activeWorkspace?.id, setActiveWorkspace]);

  if (!org && isResolvingFallback) {
    return (
      <div className="container mx-auto py-8" aria-busy="true">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="mt-3 h-4 w-72 animate-pulse rounded bg-muted" />
      </div>
    );
  }

  if (!org) {
    return (
      <NotFoundState
        title="Workspace not found"
        description={`The workspace "${workspaceSlug}" doesn't exist or you don't have access to it.`}
        action={
          <Link to="/organizations" className={notFoundActionClassName}>
            View your workspaces
          </Link>
        }
      />
    );
  }

  // Signet has no resources nested under a workspace yet, so the list is empty
  // and a resource URL reads as not found rather than crashing
  return (
    <CurrentWorkspaceProvider workspace={org}>
      <ResourceProvider resources={[]}>
        <Outlet />
      </ResourceProvider>
    </CurrentWorkspaceProvider>
  );
}
