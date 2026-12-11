import { createMiddleware } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

export { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";
export { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface OptionalAuthContext {
  userId: string | null;
  email: string | null;
  claims: Record<string, unknown>;
}

/**
 * Optional server-side Bearer token verifier for public/hybrid server functions
 * (`getSiteData`, `getSessionRole`). Never fails unauthenticated visitors.
 */
export const optionalSupabaseAuth = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    const authHeader = getRequestHeader("authorization") ?? "";
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    const accessToken = match?.[1]?.trim() ?? null;

    let auth: OptionalAuthContext = {
      userId: null,
      email: null,
      claims: {},
    };

    if (accessToken) {
      const { verifySupabaseAccessToken } = await import("./supabase.server");
      const verified = await verifySupabaseAccessToken(accessToken);
      if (verified) {
        auth = {
          userId: verified.userId,
          email: verified.email,
          claims: verified.claims,
        };
      }
    }

    return next({
      context: {
        userId: auth.userId,
        email: auth.email,
        claims: auth.claims,
      },
    });
  },
);
