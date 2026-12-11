import { createServerFn } from "@tanstack/react-start";
import { optionalSupabaseAuth, requireSupabaseAuth } from "./middleware";
import {
  bookAppointmentSchema,
  deleteRecordSchema,
  saveRecordSchema,
  uploadImageSchema,
} from "./schemas";
import type { BookingResult, SessionRoleResult, SiteData } from "./types";

/**
 * Loads site data for SSR, public pages, and the administrative panel.
 * For unauthenticated or non-manager visitors, returns strictly sanitized public data.
 */
export const getSiteData = createServerFn({ method: "GET" })
  .middleware([optionalSupabaseAuth])
  .handler(async ({ context }): Promise<SiteData> => {
    const { checkIsManagerUser, fetchRawSiteData } = await import("./supabase.server");
    const isManager = context.userId ? await checkIsManagerUser(context.userId) : false;
    return fetchRawSiteData(isManager);
  });

/**
 * Verifies the active session role strictly on the server via supabaseAdmin.
 */
export const getSessionRole = createServerFn({ method: "GET" })
  .middleware([optionalSupabaseAuth])
  .handler(async ({ context }): Promise<SessionRoleResult> => {
    const { checkIsManagerUser, isSupabaseServerConfigured } = await import("./supabase.server");
    const configured = isSupabaseServerConfigured();
    if (!context.userId || !configured) {
      return {
        authenticated: Boolean(context.userId),
        isManager: false,
        userId: context.userId,
        email: context.email,
        supabaseConfigured: configured,
      };
    }

    const isManager = await checkIsManagerUser(context.userId);
    return {
      authenticated: true,
      isManager,
      userId: context.userId,
      email: context.email,
      supabaseConfigured: configured,
    };
  });

/**
 * Books an appointment via transactional PostgreSQL RPC with advisory lock.
 * Requires an authenticated Supabase user.
 */
export const bookAppointment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => bookAppointmentSchema.parse(input))
  .handler(async ({ data }): Promise<BookingResult> => {
    const { getSupabaseAdmin } = await import("./supabase.server");
    const supabase = getSupabaseAdmin();

    const { data: rpcData, error } = await supabase.rpc("book_appointment", {
      p_service: data.serviceId,
      p_date: data.date,
      p_time: data.time.length === 5 ? `${data.time}:00` : data.time,
      p_name: data.name,
      p_phone: data.phone,
      p_email: data.email,
    });

    if (error) {
      throw new Error(error.message || "Não foi possível confirmar o agendamento.");
    }

    const row = Array.isArray(rpcData) ? rpcData[0] : rpcData;
    if (!row) {
      throw new Error("Resposta inesperada ao registrar o agendamento.");
    }

    return {
      appointment_id: String(row.appointment_id),
      client_id: String(row.client_id),
      service_id: String(row.service_id),
      service_name: String(row.service_name),
      date: String(row.date),
      time: String(row.time).slice(0, 5),
      duration: Number(row.duration),
      status: row.status,
    };
  });

/**
 * Creates or updates an administrative record.
 * Strictly requires authenticated user verified as manager via assertManagerUser.
 */
export const saveRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => saveRecordSchema.parse(input))
  .handler(async ({ data, context }): Promise<{ ok: true; id: string | number }> => {
    const { assertManagerUser, getSupabaseAdmin } = await import("./supabase.server");
    await assertManagerUser(context.userId, context.claims);

    const supabase = getSupabaseAdmin();

    if (data.entity === "settings") {
      const { error } = await supabase
        .from("settings")
        .upsert({ ...data.data, id: 1 }, { onConflict: "id" });
      if (error) {
        throw new Error(`Erro ao salvar configurações: ${error.message}`);
      }
      return { ok: true, id: 1 };
    }

    const { id, ...rest } = data.data;
    const payload: Record<string, unknown> =
      data.entity === "posts"
        ? {
            ...rest,
            published_at:
              data.data.status === "Publicado"
                ? (data.data.published_at ?? new Date().toISOString())
                : null,
          }
        : data.entity === "appointments"
          ? {
              ...rest,
              time: data.data.time.length === 5 ? `${data.data.time}:00` : data.data.time,
            }
          : { ...rest };

    const table = supabase.from(data.entity);

    if (id) {
      const { error } = await table.update(payload).eq("id", id);
      if (error) {
        throw new Error(error.message || "Falha ao atualizar registro.");
      }
      return { ok: true, id };
    }

    const { data: inserted, error } = await table.insert(payload).select("id").single();

    if (error || !inserted) {
      throw new Error(error?.message || "Falha ao criar registro.");
    }

    return { ok: true, id: String(inserted.id) };
  });

/**
 * Deletes an administrative record.
 * Strictly requires authenticated user verified as manager via assertManagerUser.
 */
export const deleteRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => deleteRecordSchema.parse(input))
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    const { assertManagerUser, getSupabaseAdmin } = await import("./supabase.server");
    await assertManagerUser(context.userId, context.claims);

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from(data.entity).delete().eq("id", data.id);
    if (error) {
      throw new Error(error.message || "Falha ao excluir registro.");
    }
    return { ok: true };
  });

/**
 * Uploads an image to the private media-images bucket under uploads/<userId>/<uuid>.<ext>.
 * Enforces server-side MIME, magic-byte, and 5 MB checks plus manager authorization.
 */
export const uploadImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => uploadImageSchema.parse(input))
  .handler(async ({ data, context }): Promise<{ storagePath: string; signedUrl: string }> => {
    const { assertManagerUser, uploadPrivateImage } = await import("./supabase.server");
    await assertManagerUser(context.userId, context.claims);

    return uploadPrivateImage(context.userId, {
      mimeType: data.mimeType,
      base64Data: data.base64Data,
    });
  });
