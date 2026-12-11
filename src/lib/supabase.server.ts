import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin as lovableSupabaseAdmin } from "@/integrations/supabase/client.server";
import { getRuntimeEnv } from "./runtime-env.server";
import {
  DEFAULT_SETTINGS,
  EMPTY_SITE_DATA,
  type Appointment,
  type Post,
  type SiteData,
} from "./types";
import { MAX_IMAGE_SIZE_BYTES, type ALLOWED_IMAGE_MIME_TYPES } from "./schemas";
import { normalizeTime } from "./domain";

export const ALLOWED_MANAGER_ROLES = new Set(["admin", "manager", "gestor"]);
export const VERIFIED_OAUTH_PROVIDERS = new Set(["google", "apple", "azure", "microsoft"]);

export const PRIVATE_MEDIA_BUCKET = "media-images";

export interface MinimalAuthUser {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  app_metadata?: {
    role?: unknown;
    roles?: unknown;
    provider?: unknown;
    providers?: unknown;
    [key: string]: unknown;
  } | null;
  user_metadata?: Record<string, unknown> | null;
  identities?: Array<{ provider?: string | null }> | null;
}

export function parseManagerEmails(raw?: string | null): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );
}

/**
 * Verifies whether a Supabase Auth user is an authorized manager.
 * Security rules:
 * 1. Accepts app_metadata.role (or app_metadata.roles) in ["admin", "manager", "gestor"].
 *    NEVER reads user_metadata for authorization.
 * 2. Accepts email allow-list ONLY when authenticated via a verified OAuth provider
 *    (google, apple, azure, microsoft) with confirmed email — NEVER via unverified
 *    email/password self-registration.
 */
export function isVerifiedManagerUser(
  user: MinimalAuthUser | null | undefined,
  managerEmails: ReadonlySet<string>,
): boolean {
  if (!user || !user.id) return false;

  const appMeta = user.app_metadata ?? {};
  const singleRole = typeof appMeta.role === "string" ? appMeta.role.trim().toLowerCase() : "";
  if (singleRole && ALLOWED_MANAGER_ROLES.has(singleRole)) {
    return true;
  }

  if (Array.isArray(appMeta.roles)) {
    const hasAllowedRole = appMeta.roles.some(
      (role) => typeof role === "string" && ALLOWED_MANAGER_ROLES.has(role.trim().toLowerCase()),
    );
    if (hasAllowedRole) return true;
  }

  const normalizedEmail = user.email?.trim().toLowerCase() ?? "";
  if (!normalizedEmail || !managerEmails.has(normalizedEmail)) {
    return false;
  }

  // Must have confirmed email AND verified OAuth provider (not email/password only)
  if (!user.email_confirmed_at) {
    return false;
  }

  const providers = new Set<string>();
  if (typeof appMeta.provider === "string") {
    providers.add(appMeta.provider.trim().toLowerCase());
  }
  if (Array.isArray(appMeta.providers)) {
    for (const p of appMeta.providers) {
      if (typeof p === "string") providers.add(p.trim().toLowerCase());
    }
  }
  if (Array.isArray(user.identities)) {
    for (const identity of user.identities) {
      if (typeof identity?.provider === "string") {
        providers.add(identity.provider.trim().toLowerCase());
      }
    }
  }

  for (const provider of providers) {
    if (VERIFIED_OAUTH_PROVIDERS.has(provider)) {
      return true;
    }
  }

  return false;
}

/**
 * Sanitizes full site data for public visitors or non-manager authenticated users.
 * Strips all client PII, finances, draft posts, inactive services, and appointment client_id/notes.
 */
export function sanitizeSiteDataForVisitor(fullData: SiteData, isManager: boolean): SiteData {
  if (isManager) {
    return { ...fullData, isManager: true };
  }

  const publicServices = fullData.services.filter((service) => service.active);
  const publicPosts = fullData.posts.filter((post) => post.status === "Publicado");
  const anonymizedAppointments: Appointment[] = fullData.appointments.map((appt) => ({
    id: appt.id,
    client_id: null,
    service_id: appt.service_id,
    date: appt.date,
    time: normalizeTime(appt.time),
    duration: appt.duration,
    status: appt.status,
    notes: "",
  }));

  return {
    services: publicServices,
    clients: [],
    appointments: anonymizedAppointments,
    finances: [],
    posts: publicPosts,
    settings: fullData.settings,
    testimonials: fullData.testimonials,
    isManager: false,
    supabaseConfigured: fullData.supabaseConfigured,
  };
}

export function detectImageMimeFromMagicBytes(
  bytes: Uint8Array,
): (typeof ALLOWED_IMAGE_MIME_TYPES)[number] | null {
  if (bytes.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return "image/png";
  }
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

const MIME_TO_EXT: Record<(typeof ALLOWED_IMAGE_MIME_TYPES)[number], string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

let adminClient: SupabaseClient | null = null;
let adminSignature = "";

export function resolveServerSupabaseEnv(): {
  url: string;
  serviceKey: string;
  managerEmailsRaw: string;
} {
  const directUrl = getRuntimeEnv("SUPABASE_URL") || getRuntimeEnv("VITE_SUPABASE_URL");
  const projectId =
    getRuntimeEnv("SUPABASE_PROJECT_ID") || getRuntimeEnv("VITE_SUPABASE_PROJECT_ID");
  const url = directUrl || (projectId ? `https://${projectId}.supabase.co` : "");

  // Lovable Cloud / Supabase server secret keys (never prefixed with VITE_)
  const serviceKey =
    getRuntimeEnv("SUPABASE_SERVICE_ROLE_KEY") || getRuntimeEnv("SUPABASE_SECRET_KEY");

  const managerEmailsRaw = getRuntimeEnv("MANAGER_EMAILS") || getRuntimeEnv("ADMIN_EMAILS");

  return { url, serviceKey, managerEmailsRaw };
}

export function isSupabaseServerConfigured(): boolean {
  const { url, serviceKey } = resolveServerSupabaseEnv();
  return Boolean(
    url && serviceKey && !url.includes("SEU-PROJETO") && !serviceKey.includes("SUA_CHAVE"),
  );
}

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function createOpaqueKeyAwareFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }
    if (
      isNewSupabaseApiKey(supabaseKey) &&
      headers.get("Authorization") === `Bearer ${supabaseKey}`
    ) {
      headers.delete("Authorization");
    }
    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

export function getSupabaseAdmin(): SupabaseClient {
  if (!isSupabaseServerConfigured()) {
    throw new Error(
      "Lovable Cloud (Supabase) não conectado no servidor. Ative o Lovable Cloud no editor do Lovable ou defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.",
    );
  }
  // Prefer Lovable Cloud's official generated supabaseAdmin when process.env is populated
  if (
    typeof process !== "undefined" &&
    process.env["SUPABASE_URL"] &&
    process.env["SUPABASE_SERVICE_ROLE_KEY"]
  ) {
    return lovableSupabaseAdmin as unknown as SupabaseClient;
  }
  const { url, serviceKey } = resolveServerSupabaseEnv();
  const signature = `${url}:${serviceKey.slice(0, 12)}`;
  if (!adminClient || adminSignature !== signature) {
    adminClient = createClient(url, serviceKey, {
      global: {
        fetch: createOpaqueKeyAwareFetch(serviceKey),
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    adminSignature = signature;
  }
  return adminClient;
}

export async function verifySupabaseAccessToken(accessToken: string | null): Promise<{
  userId: string;
  email: string | null;
  claims: Record<string, unknown>;
} | null> {
  if (!accessToken || !isSupabaseServerConfigured()) return null;
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.getUser(accessToken);
    if (error || !data.user) return null;
    return {
      userId: data.user.id,
      email: data.user.email ?? null,
      claims: {
        sub: data.user.id,
        email: data.user.email ?? null,
        app_metadata: data.user.app_metadata ?? {},
      },
    };
  } catch {
    return null;
  }
}

export async function checkIsManagerUser(userId: string | null | undefined): Promise<boolean> {
  if (!userId || !isSupabaseServerConfigured()) return false;
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.admin.getUserById(userId);
    if (error || !data.user) return false;
    const { managerEmailsRaw } = resolveServerSupabaseEnv();
    const allowList = parseManagerEmails(managerEmailsRaw);
    return isVerifiedManagerUser(data.user as MinimalAuthUser, allowList);
  } catch {
    return false;
  }
}

export async function assertManagerUser(
  userId: string | null | undefined,
  _claims?: Record<string, unknown>,
): Promise<void> {
  if (!userId) {
    throw new Error("Sessão não autenticada.");
  }
  const ok = await checkIsManagerUser(userId);
  if (!ok) {
    throw new Error("Permissão negada: acesso restrito a gestores autorizados.");
  }
}

export async function resolveSignedCoverUrl(coverUrl: string): Promise<string> {
  if (!coverUrl) return "";
  if (!coverUrl.startsWith("storage:")) {
    // Allow only safe absolute http(s) or relative app paths
    if (/^(https?:\/\/|\/)/i.test(coverUrl)) return coverUrl;
    return "";
  }
  if (!isSupabaseServerConfigured()) return "";
  const objectPath = coverUrl.slice("storage:".length).replace(/^\/+/, "");
  if (!objectPath) return "";
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.storage
    .from(PRIVATE_MEDIA_BUCKET)
    .createSignedUrl(objectPath, 3600);
  if (error || !data?.signedUrl) return "";
  return data.signedUrl;
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function uploadPrivateImage(
  userId: string,
  input: {
    mimeType: (typeof ALLOWED_IMAGE_MIME_TYPES)[number];
    base64Data: string;
  },
): Promise<{ storagePath: string; signedUrl: string }> {
  const cleanBase64 = input.base64Data.replace(/^data:[^;]+;base64,/, "").trim();
  const bytes = decodeBase64ToBytes(cleanBase64);

  if (bytes.byteLength === 0) {
    throw new Error("Imagem vazia ou corrompida.");
  }
  if (bytes.byteLength > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("A imagem excede o limite máximo de 5 MB.");
  }

  const detectedMime = detectImageMimeFromMagicBytes(bytes);
  if (!detectedMime || detectedMime !== input.mimeType) {
    throw new Error(
      "Formato de imagem inválido. Envie apenas arquivos PNG, JPG ou WebP autênticos.",
    );
  }

  const ext = MIME_TO_EXT[detectedMime];
  const objectPath = `uploads/${userId}/${globalThis.crypto.randomUUID()}.${ext}`;
  const supabase = getSupabaseAdmin();

  const { error } = await supabase.storage.from(PRIVATE_MEDIA_BUCKET).upload(objectPath, bytes, {
    contentType: detectedMime,
    upsert: false,
    cacheControl: "3600",
  });

  if (error) {
    throw new Error(`Falha ao enviar imagem para o armazenamento privado: ${error.message}`);
  }

  const storagePath = `storage:${objectPath}`;
  const signedUrl = await resolveSignedCoverUrl(storagePath);
  return { storagePath, signedUrl };
}

export async function fetchRawSiteData(isManager: boolean): Promise<SiteData> {
  if (!isSupabaseServerConfigured()) {
    return {
      ...EMPTY_SITE_DATA,
      isManager: false,
      supabaseConfigured: false,
    };
  }

  const supabase = getSupabaseAdmin();

  const [servicesRes, postsRes, settingsRes, appointmentsRes, clientsRes, financesRes] =
    await Promise.all([
      supabase.from("services").select("*").order("name", { ascending: true }),
      supabase.from("posts").select("*").order("published_at", { ascending: false }),
      supabase.from("settings").select("*").eq("id", 1).maybeSingle(),
      supabase
        .from("appointments")
        .select("*")
        .order("date", { ascending: false })
        .order("time", { ascending: false }),
      isManager
        ? supabase.from("clients").select("*").order("name", { ascending: true })
        : Promise.resolve({ data: [], error: null }),
      isManager
        ? supabase.from("finances").select("*").order("date", { ascending: false })
        : Promise.resolve({ data: [], error: null }),
    ]);

  const rawPosts = (postsRes.data ?? []) as Post[];
  const signedPosts = await Promise.all(
    rawPosts.map(async (post) => ({
      ...post,
      cover_signed_url: await resolveSignedCoverUrl(post.cover_url),
    })),
  );

  const fullData: SiteData = {
    services: (servicesRes.data ?? []).map((row) => ({
      id: String(row.id),
      name: String(row.name),
      description: String(row.description ?? ""),
      duration: Number(row.duration ?? 50),
      price: Number(row.price ?? 0),
      active: Boolean(row.active),
      audience: String(row.audience ?? ""),
      available_days: String(row.available_days ?? "1,2,3,4,5"),
    })),
    clients: isManager ? (clientsRes.data ?? []) : [],
    appointments: (appointmentsRes.data ?? []).map((row) => ({
      id: String(row.id),
      client_id: row.client_id ? String(row.client_id) : null,
      service_id: row.service_id ? String(row.service_id) : null,
      date: String(row.date),
      time: normalizeTime(String(row.time)),
      duration: Number(row.duration ?? 50),
      status: row.status,
      notes: String(row.notes ?? ""),
      ...(row.created_at ? { created_at: String(row.created_at) } : {}),
    })),
    finances: isManager
      ? (financesRes.data ?? []).map((row) => ({
          id: String(row.id),
          description: String(row.description),
          category: String(row.category ?? ""),
          type: row.type,
          amount: Number(row.amount ?? 0),
          date: String(row.date),
          status: row.status,
          method: String(row.method ?? ""),
        }))
      : [],
    posts: signedPosts,
    settings: settingsRes.data
      ? {
          ...DEFAULT_SETTINGS,
          ...settingsRes.data,
          start_hour: Number(settingsRes.data.start_hour ?? DEFAULT_SETTINGS.start_hour),
          end_hour: Number(settingsRes.data.end_hour ?? DEFAULT_SETTINGS.end_hour),
        }
      : DEFAULT_SETTINGS,
    testimonials: [],
    isManager,
    supabaseConfigured: true,
  };

  return sanitizeSiteDataForVisitor(fullData, isManager);
}
