import { z } from "zod";

const uuidOrOptional = z.string().uuid().optional();
const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;
const availableDaysRegex = /^[0-6](,[0-6])*$/;

export const appointmentStatusSchema = z.enum([
  "Pendente",
  "Confirmado",
  "Concluído",
  "Cancelado",
  "Não compareceu",
  "Bloqueado",
]);

export const serviceInputSchema = z.object({
  id: uuidOrOptional,
  name: z.string().trim().min(2, "Informe o nome da especialidade.").max(140),
  description: z.string().trim().max(2000).default(""),
  duration: z.coerce.number().int().min(15).max(480),
  price: z.coerce.number().min(0).max(100000),
  active: z.boolean().default(true),
  audience: z.string().trim().max(240).default(""),
  available_days: z
    .string()
    .trim()
    .regex(availableDaysRegex, "Selecione ao menos um dia da semana válido.")
    .default("1,2,3,4,5"),
});

export const clientInputSchema = z.object({
  id: uuidOrOptional,
  name: z.string().trim().min(2, "Informe o nome completo.").max(160),
  phone: z.string().trim().max(40).default(""),
  email: z
    .string()
    .trim()
    .refine((v) => v === "" || z.email().safeParse(v).success, {
      message: "Informe um e-mail válido.",
    })
    .default(""),
  birth_date: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v) => (v && isoDateRegex.test(v) ? v : null)),
});

export const appointmentInputSchema = z.object({
  id: uuidOrOptional,
  client_id: z.string().uuid().nullable().optional().default(null),
  service_id: z.string().uuid().nullable().optional().default(null),
  date: z.string().trim().regex(isoDateRegex, "Data inválida (AAAA-MM-DD)."),
  time: z.string().trim().regex(timeRegex, "Horário inválido (HH:MM)."),
  duration: z.coerce.number().int().min(15).max(480),
  status: appointmentStatusSchema.default("Pendente"),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const financeInputSchema = z.object({
  id: uuidOrOptional,
  description: z.string().trim().min(2, "Informe a descrição do lançamento.").max(200),
  category: z.string().trim().max(100).default(""),
  type: z.enum(["Receita", "Despesa"]),
  amount: z.coerce.number().min(0, "O valor não pode ser negativo.").max(10000000),
  date: z.string().trim().regex(isoDateRegex, "Data inválida."),
  status: z.enum(["Pago", "Pendente"]).default("Pago"),
  method: z.string().trim().max(80).default(""),
});

export const postInputSchema = z.object({
  id: uuidOrOptional,
  title: z.string().trim().min(3, "Informe o título do artigo.").max(200),
  slug: z
    .string()
    .trim()
    .min(2, "Informe um slug válido.")
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Use apenas letras minúsculas, números e hifens no slug."),
  summary: z.string().trim().max(500).default(""),
  content: z.string().trim().max(50000).default(""),
  category: z.string().trim().max(80).default(""),
  cover_url: z.string().trim().max(600).default(""),
  status: z.enum(["Rascunho", "Publicado"]).default("Rascunho"),
  published_at: z.string().nullable().optional(),
});

export const settingsInputSchema = z
  .object({
    id: z.literal(1).optional().default(1),
    name: z.string().trim().min(2, "Informe o nome da marca.").max(140),
    whatsapp: z.string().trim().max(40).default(""),
    phone: z.string().trim().max(40).default(""),
    address: z.string().trim().max(260).default(""),
    instagram: z.string().trim().max(120).default(""),
    hours: z.string().trim().max(240).default(""),
    bio: z.string().trim().max(4000).default(""),
    start_hour: z.coerce.number().int().min(0).max(22),
    end_hour: z.coerce.number().int().min(1).max(23),
    available_days: z
      .string()
      .trim()
      .regex(availableDaysRegex, "Selecione ao menos um dia da semana.")
      .default("1,2,3,4,5"),
  })
  .refine((data) => data.end_hour > data.start_hour, {
    message: "A hora final deve ser maior que a hora inicial.",
    path: ["end_hour"],
  });

export const bookAppointmentSchema = z.object({
  serviceId: z.string().uuid("Selecione uma especialidade válida."),
  date: z.string().trim().regex(isoDateRegex, "Selecione uma data válida."),
  time: z.string().trim().regex(timeRegex, "Selecione um horário válido."),
  name: z.string().trim().min(2, "Informe seu nome completo.").max(160),
  phone: z.string().trim().min(8, "Informe um telefone ou WhatsApp válido.").max(40),
  email: z.email("Informe um e-mail válido."),
});

export const saveRecordSchema = z.discriminatedUnion("entity", [
  z.object({ entity: z.literal("services"), data: serviceInputSchema }),
  z.object({ entity: z.literal("clients"), data: clientInputSchema }),
  z.object({ entity: z.literal("appointments"), data: appointmentInputSchema }),
  z.object({ entity: z.literal("finances"), data: financeInputSchema }),
  z.object({ entity: z.literal("posts"), data: postInputSchema }),
  z.object({ entity: z.literal("settings"), data: settingsInputSchema }),
]);

export const deleteRecordSchema = z.object({
  entity: z.enum(["services", "clients", "appointments", "finances", "posts"]),
  id: z.string().uuid("ID inválido para exclusão."),
});

export const ALLOWED_IMAGE_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const uploadImageSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.enum(ALLOWED_IMAGE_MIME_TYPES),
  base64Data: z.string().min(10, "Arquivo de imagem vazio."),
});
