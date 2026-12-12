import {
  SessionRecoveryNotice,
  useIdentitySync,
} from "@omnidotdev/providers/react";
import { buttonVariants } from "@omnidotdev/thornberry/button";
import {
  Outlet,
  createFileRoute,
  redirect,
  useRouter,
} from "@tanstack/react-router";

import { followSignOut, followSwitch } from "@/lib/auth/followIdentity";
import { WorkspaceProvider } from "@/lib/context";
import { EventsProvider } from "@/providers/EventsProvider";
import { getSignInState } from "@/server/functions/auth";

// Noop provider for client-side (main @omnidotdev/providers entry requires Node.js)
const eventsProvider = {
  async emit() {
    return {
      eventId: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
    };
  },
};

export const Route = createFileRoute("/_auth")({
  beforeLoad: async ({ context: { auth }, location }) => {
    // keep the page asked for (an email link, say) through sign-in
    if (!auth) {
      throw redirect({ to: "/signin", search: { redirect: location.href } });
    }

    // Workspaces come from the IDP token claims; every signed-in page
    // (workspace pages, billing, profile) reads them through the provider
    const { organizations, authStatus, idpSessionHash } =
      await getSignInState().catch(() => ({
        organizations: [],
        authStatus: undefined,
        idpSessionHash: undefined,
      }));

    return { organizations, authStatus, idpSessionHash };
  },
  component: AuthLayout,
});

/**
 * Auth layout.
 */
function AuthLayout() {
  const router = useRouter();
  const { auth, authBaseUrl, organizations, authStatus, idpSessionHash } =
    Route.useRouteContext();

  // Stay signed in as the same account as Omni (follow a switch or sign-out
  // made in another app), and restore a sign-in Omni ended, once across every
  // tab so tabs never race each other's sign-in
  const { recovery, signInAgain } = useIdentitySync({
    authBaseUrl,
    subject: auth?.user?.identityProviderId,
    authStatus,
    idpSessionHash,
    onSignedOut: followSignOut,
    onSwitched: followSwitch,
    recheck: () => router.invalidate(),
  });

  // A sign-in that ended shows a short wait while it is restored, or a "Sign
  // in again" prompt, never empty workspace pages
  if (recovery !== "idle") {
    return (
      <SessionRecoveryNotice
        recovery={recovery}
        onSignIn={signInAgain}
        className="container mx-auto flex flex-col items-center gap-3 px-4 py-24 text-center"
        titleClassName="text-xl font-semibold"
        textClassName="text-sm text-muted-foreground"
        buttonClassName={buttonVariants({ className: "mt-2" })}
      />
    );
  }

  return (
    <WorkspaceProvider workspaces={organizations}>
      <EventsProvider provider={eventsProvider}>
        <Outlet />
      </EventsProvider>
    </WorkspaceProvider>
  );
}
