import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function readClientEnv(key: string): string {
  if (typeof import.meta === "undefined" || !import.meta.env) return "";
  const val = (import.meta.env as Record<string, unknown>)[key];
  return typeof val === "string" ? val.trim() : "";
}

function resolveClientSupabaseConfig(): { url: string; publishableKey: string } {
  const directUrl = readClientEnv("VITE_SUPABASE_URL");
  const projectId = readClientEnv("VITE_SUPABASE_PROJECT_ID");
  const url = directUrl || (projectId ? `https://${projectId}.supabase.co` : "");

  // Lovable Cloud injects VITE_SUPABASE_PUBLISHABLE_KEY; fallback to VITE_SUPABASE_ANON_KEY.
  const publishableKey =
    readClientEnv("VITE_SUPABASE_PUBLISHABLE_KEY") || readClientEnv("VITE_SUPABASE_ANON_KEY");

  return { url, publishableKey };
}

let cachedClient: SupabaseClient | null = null;
let cachedKey = "";

export function isSupabaseClientConfigured(): boolean {
  const { url, publishableKey } = resolveClientSupabaseConfig();
  return Boolean(
    url && publishableKey && !url.includes("SEU-PROJETO") && !publishableKey.includes("SUA_CHAVE"),
  );
}

export function getSupabaseClient(): SupabaseClient | null {
  if (typeof window === "undefined") return null;
  if (!isSupabaseClientConfigured()) return null;

  const { url, publishableKey } = resolveClientSupabaseConfig();
  const signature = `${url}:${publishableKey.slice(0, 12)}`;
  if (!cachedClient || cachedKey !== signature) {
    cachedClient = createClient(url, publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
    cachedKey = signature;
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
