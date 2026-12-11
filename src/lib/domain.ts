import type { Appointment, AppointmentStatus, Finance, Service } from "./types";

export const NON_BLOCKING_STATUSES: ReadonlySet<AppointmentStatus> = new Set([
  "Cancelado",
  "Não compareceu",
]);

export const CHART_PALETTE = [
  "#651D2B", // Bordeaux
  "#B88A3D", // Dourado
  "#173D31", // Verde esmeralda
  "#80501F", // Bronze
  "#D9B66F", // Champagne
  "#39271F", // Café
] as const;

export function normalizeTime(time: string): string {
  const parts = time.trim().split(":");
  const h = Number.parseInt(parts[0] ?? "0", 10);
  const m = Number.parseInt(parts[1] ?? "0", 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return "00:00";
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function timeToMinutes(time: string): number {
  const [hStr = "0", mStr = "0"] = normalizeTime(time).split(":");
  return Number.parseInt(hStr, 10) * 60 + Number.parseInt(mStr, 10);
}

export function minutesToTime(minutes: number): string {
  const safe = Math.max(0, Math.min(23 * 60 + 59, Math.floor(minutes)));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function intervalsOverlap(
  aStart: number,
  aDuration: number,
  bStart: number,
  bDuration: number,
): boolean {
  const aEnd = aStart + Math.max(1, aDuration);
  const bEnd = bStart + Math.max(1, bDuration);
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Checks whether a candidate appointment overlaps any active appointment or block
 * on the same date. Cancelled and no-show records do not block the slot.
 */
export function overlaps(
  appointments: ReadonlyArray<Pick<Appointment, "id" | "date" | "time" | "duration" | "status">>,
  candidate: {
    id?: string | undefined;
    date: string;
    time: string;
    duration: number;
    status?: AppointmentStatus | undefined;
  },
): boolean {
  if (candidate.status && NON_BLOCKING_STATUSES.has(candidate.status)) {
    return false;
  }

  const candStart = timeToMinutes(candidate.time);
  return appointments.some((existing) => {
    if (candidate.id && existing.id === candidate.id) return false;
    if (existing.date !== candidate.date) return false;
    if (NON_BLOCKING_STATUSES.has(existing.status)) return false;

    const existingStart = timeToMinutes(existing.time);
    return intervalsOverlap(candStart, candidate.duration, existingStart, existing.duration);
  });
}

export function parseAvailableDays(daysCsv?: string | null): number[] {
  if (!daysCsv || !daysCsv.trim()) return [1, 2, 3, 4, 5];
  const parsed = daysCsv
    .split(",")
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);
  return parsed.length > 0 ? Array.from(new Set(parsed)).sort((a, b) => a - b) : [1, 2, 3, 4, 5];
}

export function getDayOfWeekFromIsoDate(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map((v) => Number.parseInt(v, 10));
  if (!y || !m || !d) return -1;
  return new Date(y, m - 1, d).getDay();
}

export function isDateAvailableForService(
  dateStr: string,
  serviceAvailableDays?: string,
  settingsAvailableDays?: string,
): boolean {
  const dow = getDayOfWeekFromIsoDate(dateStr);
  if (dow < 0) return false;
  const activeDays = parseAvailableDays(
    serviceAvailableDays?.trim() ? serviceAvailableDays : settingsAvailableDays,
  );
  return activeDays.includes(dow);
}

export function getAvailableTimeSlots(params: {
  date: string;
  duration: number;
  startHour: number;
  endHour: number;
  availableDays: string;
  appointments: ReadonlyArray<Pick<Appointment, "id" | "date" | "time" | "duration" | "status">>;
  stepMinutes?: number;
  now?: Date;
}): string[] {
  const {
    date,
    duration,
    startHour,
    endHour,
    availableDays,
    appointments,
    stepMinutes = 30,
    now = new Date(),
  } = params;

  if (!date || !isDateAvailableForService(date, availableDays)) {
    return [];
  }

  const startMin = Math.max(0, startHour * 60);
  const endMin = Math.min(24 * 60, endHour * 60);
  const todayIso = formatLocalIsoDate(now);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const slots: string[] = [];
  for (let m = startMin; m + duration <= endMin; m += stepMinutes) {
    if (date === todayIso && m <= currentMinutes + 15) {
      continue;
    }
    const time = minutesToTime(m);
    if (!overlaps(appointments, { date, time, duration, status: "Pendente" })) {
      slots.push(time);
    }
  }
  return slots;
}

export interface ServiceBreakdownItem {
  serviceId: string;
  name: string;
  count: number;
  revenue: number;
  sharePercent: number;
  color: string;
}

export interface MonthlyPerformancePoint {
  monthKey: string; // YYYY-MM
  label: string; // Ex: Jan/26
  receitas: number;
  despesas: number;
  resultado: number;
  atendimentos: number;
  byService: Record<string, number>;
}

export interface TotalsSummary {
  totalAppointments: number;
  completedAppointments: number;
  upcomingAppointments: number;
  revenue: number;
  expenses: number;
  netResult: number;
  averageTicket: number;
  serviceSharePercent: number;
  byService: ServiceBreakdownItem[];
  monthly: MonthlyPerformancePoint[];
}

const MONTH_NAMES_PT = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-");
  const idx = Number.parseInt(m ?? "1", 10) - 1;
  const label = MONTH_NAMES_PT[idx] ?? m;
  return `${label}/${(y ?? "").slice(-2)}`;
}

/**
 * Computes financial and appointment KPIs, service breakdown, and monthly time series.
 * Supports optional service filter (`filterServiceId`) and optional date range (`from`/`to`).
 */
export function totals(params: {
  finances: ReadonlyArray<Finance>;
  appointments: ReadonlyArray<Appointment>;
  services: ReadonlyArray<Service>;
  filterServiceId?: string | null | undefined;
  fromDate?: string | undefined;
  toDate?: string | undefined;
}): TotalsSummary {
  const { finances, appointments, services, filterServiceId, fromDate, toDate } = params;

  const serviceMap = new Map<string, Service>();
  services.forEach((s) => serviceMap.set(s.id, s));

  const inRange = (dateStr: string) => {
    if (fromDate && dateStr < fromDate) return false;
    if (toDate && dateStr > toDate) return false;
    return true;
  };

  // All non-blocked, non-cancelled appointments in date range
  const validAppointmentsAll = appointments.filter(
    (a) =>
      inRange(a.date) &&
      a.status !== "Bloqueado" &&
      a.status !== "Cancelado" &&
      a.status !== "Não compareceu",
  );

  const validAppointments = filterServiceId
    ? validAppointmentsAll.filter((a) => a.service_id === filterServiceId)
    : validAppointmentsAll;

  const completedAppointments = validAppointments.filter((a) => a.status === "Concluído").length;
  const upcomingAppointments = validAppointments.filter(
    (a) => a.status === "Pendente" || a.status === "Confirmado",
  ).length;

  const appointmentsRevenue = (items: ReadonlyArray<Appointment>) =>
    items.reduce((sum, item) => {
      if (
        item.status === "Cancelado" ||
        item.status === "Não compareceu" ||
        item.status === "Bloqueado"
      ) {
        return sum;
      }
      const svc = item.service_id ? serviceMap.get(item.service_id) : undefined;
      return sum + (svc ? Number(svc.price) || 0 : 0);
    }, 0);

  const rangeFinances = finances.filter((f) => inRange(f.date));
  const paidFinancesRevenue = rangeFinances
    .filter((f) => f.type === "Receita" && f.status === "Pago")
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);
  const allFinancesRevenue = rangeFinances
    .filter((f) => f.type === "Receita")
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);
  const totalExpenses = rangeFinances
    .filter((f) => f.type === "Despesa")
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  const filteredAppointmentRev = appointmentsRevenue(validAppointments);
  const totalAppointmentRevAll = appointmentsRevenue(validAppointmentsAll);

  // When unfiltered, prefer recorded financial revenues when present, falling back to realized appointments revenue.
  // When filtered by a specific service, reflect the revenue of that service's appointments directly.
  const revenue = filterServiceId
    ? filteredAppointmentRev
    : allFinancesRevenue > 0
      ? paidFinancesRevenue > 0
        ? paidFinancesRevenue
        : allFinancesRevenue
      : totalAppointmentRevAll;

  const expenses = filterServiceId ? 0 : totalExpenses;
  const netResult = revenue - expenses;
  const averageTicket =
    validAppointments.length > 0 ? filteredAppointmentRev / validAppointments.length : 0;

  // Service breakdown (always computed over all valid appointments in range so Donut remains interactive)
  const countsByService = new Map<string, { count: number; revenue: number }>();
  validAppointmentsAll.forEach((appt) => {
    const key = appt.service_id ?? "sem-especialidade";
    const svc = appt.service_id ? serviceMap.get(appt.service_id) : undefined;
    const price = svc ? Number(svc.price) || 0 : 0;
    const curr = countsByService.get(key) ?? { count: 0, revenue: 0 };
    curr.count += 1;
    curr.revenue += price;
    countsByService.set(key, curr);
  });

  const totalAllCount = validAppointmentsAll.length;
  const orderedServices: ServiceBreakdownItem[] = services.map((svc, idx) => {
    const agg = countsByService.get(svc.id) ?? { count: 0, revenue: 0 };
    return {
      serviceId: svc.id,
      name: svc.name,
      count: agg.count,
      revenue: agg.revenue,
      sharePercent: totalAllCount > 0 ? (agg.count / totalAllCount) * 100 : 0,
      color: CHART_PALETTE[idx % CHART_PALETTE.length] ?? CHART_PALETTE[0],
    };
  });

  // Include unassigned appointments if any exist
  const unassigned = countsByService.get("sem-especialidade");
  if (unassigned && unassigned.count > 0) {
    orderedServices.push({
      serviceId: "sem-especialidade",
      name: "Outros atendimentos",
      count: unassigned.count,
      revenue: unassigned.revenue,
      sharePercent: totalAllCount > 0 ? (unassigned.count / totalAllCount) * 100 : 0,
      color: CHART_PALETTE[orderedServices.length % CHART_PALETTE.length] ?? CHART_PALETTE[0],
    });
  }

  const selectedBreakdown = filterServiceId
    ? orderedServices.find((item) => item.serviceId === filterServiceId)
    : undefined;
  const serviceSharePercent = selectedBreakdown ? selectedBreakdown.sharePercent : 100;

  // Monthly time series
  const monthBuckets = new Map<string, MonthlyPerformancePoint>();
  const ensureMonth = (monthKey: string) => {
    let bucket = monthBuckets.get(monthKey);
    if (!bucket) {
      bucket = {
        monthKey,
        label: formatMonthLabel(monthKey),
        receitas: 0,
        despesas: 0,
        resultado: 0,
        atendimentos: 0,
        byService: {},
      };
      monthBuckets.set(monthKey, bucket);
    }
    return bucket;
  };

  if (!filterServiceId && rangeFinances.length > 0) {
    rangeFinances.forEach((f) => {
      const monthKey = f.date.slice(0, 7);
      const bucket = ensureMonth(monthKey);
      if (f.type === "Receita") {
        bucket.receitas += Number(f.amount || 0);
      } else {
        bucket.despesas += Number(f.amount || 0);
      }
    });
  }

  validAppointments.forEach((a) => {
    const monthKey = a.date.slice(0, 7);
    const bucket = ensureMonth(monthKey);
    const svc = a.service_id ? serviceMap.get(a.service_id) : undefined;
    const price = svc ? Number(svc.price) || 0 : 0;

    bucket.atendimentos += 1;
    if (a.service_id) {
      bucket.byService[a.service_id] = (bucket.byService[a.service_id] ?? 0) + 1;
    }

    if (filterServiceId || rangeFinances.length === 0) {
      bucket.receitas += price;
    }
  });

  // Also track per-service counts for unfiltered stacked bar mode
  if (!filterServiceId) {
    validAppointmentsAll.forEach((a) => {
      const monthKey = a.date.slice(0, 7);
      const bucket = ensureMonth(monthKey);
      if (a.service_id && bucket.byService[a.service_id] === undefined) {
        bucket.byService[a.service_id] = 0;
      }
    });
  }

  const monthly = Array.from(monthBuckets.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((item) => ({
      ...item,
      resultado: item.receitas - item.despesas,
    }));

  return {
    totalAppointments: validAppointments.length,
    completedAppointments,
    upcomingAppointments,
    revenue,
    expenses,
    netResult,
    averageTicket,
    serviceSharePercent,
    byService: orderedServices.filter((s) => s.count > 0 || services.length > 0),
    monthly,
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatDateBR(dateStr?: string | null): string {
  if (!dateStr) return "";
  const clean = dateStr.slice(0, 10);
  const [y, m, d] = clean.split("-");
  if (!y || !m || !d) return dateStr;
  return `${d}/${m}/${y}`;
}

export function formatTimeBR(timeStr?: string | null): string {
  if (!timeStr) return "";
  return normalizeTime(timeStr);
}

export function formatLocalIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

export function getInitials(nameOrEmail?: string | null): string {
  if (!nameOrEmail) return "PM";
  const cleaned = nameOrEmail.trim();
  if (!cleaned) return "PM";
  const parts = cleaned
    .replace(/@.*/, "")
    .split(/[\s._-]+/)
    .filter(Boolean);
  if (parts.length === 0) return "PM";
  const firstPart = parts[0] ?? "";
  const lastPart = parts[parts.length - 1] ?? "";
  if (parts.length === 1) return firstPart.slice(0, 2).toUpperCase();
  return `${firstPart[0] ?? ""}${lastPart[0] ?? ""}`.toUpperCase();
}

export function buildWhatsAppUrl(rawPhone: string, message?: string): string | null {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const full = digits.startsWith("55") ? digits : `55${digits}`;
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${full}${query}`;
}

export function buildInstagramUrl(rawHandle: string): string | null {
  const trimmed = rawHandle.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const handle = trimmed.replace(/^@+/, "");
  return handle ? `https://instagram.com/${encodeURIComponent(handle)}` : null;
}

export function buildMapsUrl(address: string): string | null {
  const trimmed = address.trim();
  if (!trimmed) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
}

export const WEEKDAY_LABELS: ReadonlyArray<{ value: number; short: string; label: string }> = [
  { value: 0, short: "Dom", label: "Domingo" },
  { value: 1, short: "Seg", label: "Segunda-feira" },
  { value: 2, short: "Ter", label: "Terça-feira" },
  { value: 3, short: "Qua", label: "Quarta-feira" },
  { value: 4, short: "Qui", label: "Quinta-feira" },
  { value: 5, short: "Sex", label: "Sexta-feira" },
  { value: 6, short: "Sáb", label: "Sábado" },
];
