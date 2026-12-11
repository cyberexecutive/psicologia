import { createMiddleware } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { getClientAccessToken } from "./supabase";

const SAFE_HTTP_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function isSameOriginRequest(request: Request): boolean {
  if (SAFE_HTTP_METHODS.has(request.method.toUpperCase())) {
    return true;
  }

  let requestOrigin: string;
  try {
    requestOrigin = new URL(request.url).origin;
  } catch {
    return false;
  }

  const configuredOrigin = (() => {
    const raw = process.env["VITE_SITE_URL"];
    if (!raw) return null;
    try {
      return new URL(raw).origin;
    } catch {
      return null;
    }
  })();

  const allowedOrigins = new Set<string>([requestOrigin]);
  if (configuredOrigin) allowedOrigins.add(configuredOrigin);

  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite !== null) {
    if (secFetchSite === "same-origin") return true;
    return false;
  }

  const origin = request.headers.get("origin");
  if (origin !== null) {
    return allowedOrigins.has(origin);
  }

  const referer = request.headers.get("referer");
  if (referer !== null) {
    try {
      const refOrigin = new URL(referer).origin;
      return allowedOrigins.has(refOrigin);
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * Global request middleware protecting all state-changing HTTP requests against CSRF.
 */
export const csrfMiddleware = createMiddleware({ type: "request" }).server(
  async ({ request, next }) => {
    if (!isSameOriginRequest(request)) {
      return new Response("Forbidden: verificação CSRF falhou.", {
        status: 403,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }
    return next();
  },
);

export interface SupabaseAuthContext {
  userId: string | null;
  email: string | null;
  claims: Record<string, unknown>;
  accessToken: string | null;
}

/**
 * Global function middleware:
 * - On the browser, attaches the active Supabase access token as Authorization: Bearer.
 * - On the server, verifies the Bearer token via supabaseAdmin and injects userId/claims.
 */
export const attachSupabaseAuth = createMiddleware({ type: "function" })
  .client(async ({ next }) => {
    const token = await getClientAccessToken();
    return token ? next({ headers: { Authorization: `Bearer ${token}` } }) : next();
  })
  .server(async ({ next }) => {
    const authHeader = getRequestHeader("authorization") ?? "";
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    const accessToken = match?.[1]?.trim() ?? null;

    let auth: SupabaseAuthContext = {
      userId: null,
      email: null,
      claims: {},
      accessToken: null,
    };

    if (accessToken) {
      const { verifySupabaseAccessToken } = await import("./supabase.server");
      const verified = await verifySupabaseAccessToken(accessToken);
      if (verified) {
        auth = {
          userId: verified.userId,
          email: verified.email,
          claims: verified.claims,
          accessToken,
        };
      }
    }

    return next({
      context: {
        userId: auth.userId,
        email: auth.email,
        claims: auth.claims,
        accessToken: auth.accessToken,
      },
    });
  });

/**
 * Middleware for authenticated server functions (booking and admin mutations).
 */
export const requireSupabaseAuth = createMiddleware({ type: "function" })
  .middleware([attachSupabaseAuth])
  .server(async ({ context, next }) => {
    if (!context.userId) {
      throw new Error("Autenticação obrigatória. Faça login para continuar.");
    }
    return next({
      context: {
        userId: context.userId,
        email: context.email,
        claims: context.claims,
      },
    });
  });
