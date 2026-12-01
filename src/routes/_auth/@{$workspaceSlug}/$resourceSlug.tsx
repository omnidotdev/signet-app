import { Link, Outlet, createFileRoute } from "@tanstack/react-router";

import { NotFoundState, notFoundActionClassName } from "@/components/layout";
import { useResource } from "@/lib/context";

export const Route = createFileRoute("/_auth/@{$workspaceSlug}/$resourceSlug")({
  beforeLoad: async ({ params }) => {
    return { resourceSlug: params.resourceSlug };
  },
  component: ResourceLayout,
});

/**
 * Resource layout.
 * Wraps all routes under a nested resource
 * (`/@{$workspaceSlug}/$resourceSlug/`). The resource is a flat, user-minted
 * item under the workspace handle, and demonstrates how the `~` admin sentinel
 * composes again at a nested level. A slug that matches no resource the
 * workspace lists renders a not-found state with a way back
 */
function ResourceLayout() {
  const { workspaceSlug, resourceSlug } = Route.useParams();
  const { resources } = useResource();

  const resource = resources.find((r) => r.slug === resourceSlug);

  if (!resource) {
    return (
      <NotFoundState
        title="Resource not found"
        description={`"${resourceSlug}" doesn't exist in this workspace or you don't have access to it.`}
        action={
          <Link
            to="/@{$workspaceSlug}"
            params={{ workspaceSlug }}
            className={notFoundActionClassName}
          >
            Back to workspace
          </Link>
        }
      />
    );
  }

  return <Outlet />;
}
