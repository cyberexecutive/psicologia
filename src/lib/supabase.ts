import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl =
  typeof import.meta !== "undefined" ? String(import.meta.env?.["VITE_SUPABASE_URL"] ?? "") : "";
const supabaseAnonKey =
  typeof import.meta !== "undefined"
    ? String(import.meta.env?.["VITE_SUPABASE_ANON_KEY"] ?? "")
    : "";

let cachedClient: SupabaseClient | null = null;

export function isSupabaseClientConfigured(): boolean {
  return Boolean(
    supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes("SEU-PROJETO") &&
    !supabaseAnonKey.includes("SUA_CHAVE"),
  );
}

export function getSupabaseClient(): SupabaseClient | null {
  if (typeof window === "undefined") return null;
  if (!isSupabaseClientConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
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
