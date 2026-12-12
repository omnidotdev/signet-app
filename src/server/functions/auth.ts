import { ensureFreshAccessToken, isInvalidGrant } from "@omnidotdev/providers";
import { hashIdpSession } from "@omnidotdev/providers/auth";
import { redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequest, getRequestHeaders } from "@tanstack/react-start/server";
import { decodeJwt } from "jose";

import auth from "@/lib/auth/auth";
import { buildIdpLogoutUrl } from "@/lib/auth/idpLogout";
import {
  AUTH_BASE_URL,
  AUTH_CLIENT_ID,
  BASE_URL,
} from "@/lib/config/env.config";
import { resolveOrganizationClaims } from "@/server/organizationClaims";

import type { AuthStatus, OrganizationClaim } from "@omnidotdev/providers/auth";

/**
 * Fetch the current user session.
 * Returns session with user info if authenticated, null otherwise.
 */
export const fetchSession = createServerFn().handler(async () => {
  const headers = getRequestHeaders();
  const session = await auth.api.getSession({ headers });

  // Identity provider base URL, so the browser can check its Omni session
  // (the client bundle carries no build-time auth config)
  const authBaseUrl = AUTH_BASE_URL as string | undefined;

  if (!session) return { session: null, authBaseUrl };

  // Get access token and identity provider ID for downstream use
  let accessToken: string | undefined;
  let identityProviderId: string | undefined;

  try {
    const tokenResult = await ensureFreshAccessToken({
      getAccessToken: () =>
        auth.api.getAccessToken({
          body: { useAccountCookie: true },
          headers,
        }),
      refreshToken: () =>
        auth.api.refreshToken({
          body: { useAccountCookie: true },
          headers,
        }),
    });
    accessToken = tokenResult?.accessToken;

    // Decode identity claims from the ID token — signature was already
    // verified during the OAuth flow; the token is retrieved from our
    // own trusted auth storage so re-verification is unnecessary
    if (tokenResult?.idToken) {
      const payload = decodeJwt(tokenResult.idToken);
      identityProviderId = payload.sub;
    }
  } catch (err) {
    console.error("[fetchSession] Error getting access token:", err);

    if (isInvalidGrant(err)) {
      console.warn("[fetchSession] Invalid refresh token, clearing session");
      try {
        await auth.api.signOut({ headers });
      } catch {
        // Sign-out may fail if session is already corrupt
      }
      return { session: null, authBaseUrl };
    }
  }

  // Whitelist the returned fields: the raw session carries the session token
  // (the httpOnly cookie value), client IP, and user agent
  return {
    session: {
      accessToken,
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
        identityProviderId,
      },
    },
    authBaseUrl,
  };
});

/**
 * Sign out and redirect to home page.
 * @knipignore - Exported for downstream use
 */
export const signOutAndRedirect = createServerFn({ method: "POST" }).handler(
  async () => {
    const headers = getRequestHeaders();
    await auth.api.signOut({ headers });
    throw redirect({ to: "/" });
  },
);

/**
 * Build the IDP end_session URL for federated logout
 */
export function getIdpLogoutUrl(idTokenHint?: string): string | null {
  // Returns null (falling back to a local-only sign-out) unless every part is
  // present, including the id token: Gatekeeper's end-session endpoint requires
  // id_token_hint, so redirecting without it 400s and breaks sign-out. The id
  // token may be absent after a token refresh, which does not re-issue one.
  return buildIdpLogoutUrl({
    authBaseUrl: AUTH_BASE_URL,
    clientId: AUTH_CLIENT_ID,
    redirectUri: BASE_URL,
    idTokenHint,
  });
}

/**
 * Sign out from the local session (server-side)
 * Returns the IDP logout URL for federated logout redirect
 */
export const signOutLocal = createServerFn({ method: "POST" }).handler(
  async () => {
    const request = getRequest();
    const headers = request.headers;

    // Grab the ID token before we destroy the local session
    let idToken: string | undefined;
    try {
      const tokenResult = await auth.api.getAccessToken({
        body: { useAccountCookie: true },
        headers,
      });
      idToken = tokenResult?.idToken;
    } catch {
      // Token may already be expired — proceed with logout anyway
    }

    await auth.api.signOut({ headers });

    return { idpLogoutUrl: getIdpLogoutUrl(idToken) };
  },
);

/** The signed-in user's workspaces, and how Gatekeeper judges the sign-in */
interface SignInState {
  organizations: OrganizationClaim[];
  /**
   * `degraded` without an access token, `ended` once Gatekeeper refuses it
   * (signed out or replaced elsewhere); unset when signed out
   */
  authStatus?: AuthStatus;
  /** Fingerprint of the Gatekeeper session the sign-in belongs to */
  idpSessionHash?: string;
}

/**
 * Read user organizations from IDP token claims, with the sign-in's status.
 * No organizations if unauthenticated or no claims are present
 */
const readSignIn = async (): Promise<SignInState> => {
  const headers = getRequestHeaders();
  const session = await auth.api.getSession({ headers });
  if (!session) return { organizations: [] };

  try {
    const tokenResult = await ensureFreshAccessToken({
      getAccessToken: () =>
        auth.api.getAccessToken({
          body: { useAccountCookie: true },
          headers,
        }),
      refreshToken: () =>
        auth.api.refreshToken({
          body: { useAccountCookie: true },
          headers,
        }),
    });
    let authStatus: AuthStatus = tokenResult?.accessToken
      ? "active"
      : "degraded";

    if (!tokenResult?.idToken) return { organizations: [], authStatus };

    const claims = decodeJwt(tokenResult.idToken);
    const organizations = await resolveOrganizationClaims(
      claims,
      tokenResult.accessToken,
      {
        onRejected: () => {
          authStatus = "ended";
        },
      },
    );
    const idpSessionHash =
      typeof claims.sid === "string" && claims.sid
        ? await hashIdpSession(claims.sid)
        : undefined;

    return { organizations, authStatus, idpSessionHash };
  } catch {
    return { organizations: [], authStatus: "degraded" };
  }
};

/**
 * Get user organizations from IDP token claims.
 * Returns an empty array if unauthenticated or no claims are present.
 */
export const getUserOrganizations = createServerFn().handler(
  async (): Promise<OrganizationClaim[]> => (await readSignIn()).organizations,
);

/**
 * Get user organizations with how Gatekeeper judges the sign-in, so a signed-in
 * page can restore a sign-in that ended instead of showing no workspaces
 */
export const getSignInState = createServerFn().handler(() => readSignIn());
