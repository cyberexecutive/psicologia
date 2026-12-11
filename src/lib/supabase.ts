import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase as lovableSupabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

function readClientEnv(key: string): string {
  if (typeof import.meta === "undefined" || !import.meta.env) return "";
  const val = (import.meta.env as Record<string, unknown>)[key];
  return typeof val === "string" ? val.trim() : "";
}

export function isSupabaseClientConfigured(): boolean {
  const url = readClientEnv("VITE_SUPABASE_URL");
  const key =
    readClientEnv("VITE_SUPABASE_PUBLISHABLE_KEY") || readClientEnv("VITE_SUPABASE_ANON_KEY");
  return Boolean(url && key && !url.includes("SEU-PROJETO") && !key.includes("SUA_CHAVE"));
}

/**
 * Returns Lovable Cloud's official generated Supabase client (with brokeredPreviewStorage
 * and opaque sb_publishable_ API key handling).
 */
export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (typeof window === "undefined") return null;
  if (!isSupabaseClientConfigured()) return null;
  return lovableSupabase;
}

export async function getClientAccessToken(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data } = await client.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}
