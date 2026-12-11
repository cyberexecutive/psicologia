import { useEffect, useState, useSyncExternalStore } from "react";
import { queryOptions, useQueryClient } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import { getSessionRole, getSiteData } from "./site.functions";
import { getSupabaseClient, isSupabaseClientConfigured } from "./supabase";

export const queryKeys = {
  siteData: ["site-data"] as const,
  sessionRole: ["session-role"] as const,
};

export const siteDataQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.siteData,
    queryFn: () => getSiteData(),
    staleTime: 30_000,
  });

export const sessionRoleQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.sessionRole,
    queryFn: () => getSessionRole(),
    staleTime: 15_000,
  });

const emptySubscribe = () => () => {};

/**
 * SSR hydration guard for browser-only measurement libraries such as Recharts.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export interface AuthHookState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  configured: boolean;
  displayName: string;
  email: string;
  signOut: () => Promise<void>;
}

export function useAuth(): AuthHookState {
  const queryClient = useQueryClient();
  const configured = isSupabaseClientConfigured();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(
    () => typeof window !== "undefined" && configured,
  );

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;

    let mounted = true;
    client.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      setLoading(false);
      void queryClient.invalidateQueries({ queryKey: queryKeys.sessionRole });
      void queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [queryClient]);

  const user = session?.user ?? null;
  const userMeta = user?.user_metadata as Record<string, unknown> | undefined;
  const metaName =
    (typeof userMeta?.["full_name"] === "string" && userMeta["full_name"]) ||
    (typeof userMeta?.["name"] === "string" && userMeta["name"]) ||
    "";
  const email = user?.email ?? "";
  const displayName = metaName.trim() || email.split("@")[0] || "Conta";

  const signOut = async () => {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    setSession(null);
    await queryClient.invalidateQueries({ queryKey: queryKeys.sessionRole });
    await queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
  };

  return {
    session,
    user,
    loading,
    configured,
    displayName,
    email,
    signOut,
  };
}
