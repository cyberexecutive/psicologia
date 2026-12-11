import { describe, expect, it } from "vitest";
import { getAvailableTimeSlots, overlaps, totals } from "@/lib/domain";
import type { Appointment, Finance, Service } from "@/lib/types";

// Dados puramente técnicos/anônimos para validar fórmulas matemáticas e regras de agenda
const SVC_A: Service = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Atendimento Tipo A",
  description: "",
  duration: 50,
  price: 200,
  active: true,
  audience: "",
  available_days: "1,2,3,4,5",
};

const SVC_B: Service = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Atendimento Tipo B",
  description: "",
  duration: 60,
  price: 300,
  active: true,
  audience: "",
  available_days: "1,3,5",
};

describe("Regras de negócio — overlaps (anti-sobreposição)", () => {
  const existing: Appointment[] = [
    {
      id: "a1",
      client_id: null,
      service_id: SVC_A.id,
      date: "2026-12-14",
      time: "10:00",
      duration: 50,
      status: "Confirmado",
    },
    {
      id: "a2",
      client_id: null,
      service_id: null,
      date: "2026-12-14",
      time: "12:00",
      duration: 60,
      status: "Bloqueado",
    },
    {
      id: "a3",
      client_id: null,
      service_id: SVC_A.id,
      date: "2026-12-14",
      time: "14:00",
      duration: 50,
      status: "Cancelado",
    },
    {
      id: "a4",
      client_id: null,
      service_id: SVC_A.id,
      date: "2026-12-14",
      time: "15:00",
      duration: 50,
      status: "Não compareceu",
    },
  ];

  it("detecta sobreposição parcial com atendimento ativo", () => {
    expect(
      overlaps(existing, {
        date: "2026-12-14",
        time: "10:30",
        duration: 50,
        status: "Pendente",
      }),
    ).toBe(true);
  });

  it("permite encaixe exatamente no término do atendimento anterior", () => {
    expect(
      overlaps(existing, {
        date: "2026-12-14",
        time: "10:50",
        duration: 50,
        status: "Pendente",
      }),
    ).toBe(false);
  });

  it("bloqueia conflito com horário marcado como Bloqueado", () => {
    expect(
      overlaps(existing, {
        date: "2026-12-14",
        time: "12:15",
        duration: 30,
        status: "Confirmado",
      }),
    ).toBe(true);
  });

  it("ignora registros Cancelados e Não compareceu na checagem de conflito", () => {
    expect(
      overlaps(existing, {
        date: "2026-12-14",
        time: "14:00",
        duration: 50,
        status: "Pendente",
      }),
    ).toBe(false);
    expect(
      overlaps(existing, {
        date: "2026-12-14",
        time: "15:10",
        duration: 40,
        status: "Confirmado",
      }),
    ).toBe(false);
  });

  it("ignora o próprio ID ao editar um agendamento existente", () => {
    expect(
      overlaps(existing, {
        id: "a1",
        date: "2026-12-14",
        time: "10:00",
        duration: 50,
        status: "Confirmado",
      }),
    ).toBe(false);
  });

  it("gera slots disponíveis respeitando expediente, dias ativos e conflitos", () => {
    // 2026-12-14 é segunda-feira (dia 1)
    const slots = getAvailableTimeSlots({
      date: "2026-12-14",
      duration: 60,
      startHour: 9,
      endHour: 14,
      availableDays: "1,2,3,4,5",
      appointments: existing,
      stepMinutes: 60,
      now: new Date(2026, 11, 10, 8, 0),
    });

    // 09:00 cabe (09:00-10:00), 10:00 colide com a1, 11:00 cabe (11:00-12:00), 12:00 colide com bloqueio a2, 13:00 cabe (13:00-14:00)
    expect(slots).toEqual(["09:00", "11:00", "13:00"]);
  });

  it("retorna lista vazia em dia da semana não atendido", () => {
    // 2026-12-13 é domingo (dia 0)
    const slots = getAvailableTimeSlots({
      date: "2026-12-13",
      duration: 50,
      startHour: 8,
      endHour: 18,
      availableDays: "1,2,3,4,5",
      appointments: [],
      now: new Date(2026, 11, 10, 8, 0),
    });
    expect(slots).toEqual([]);
  });
});

describe("Regras de negócio — totals (KPIs, filtro por tipo e série mensal)", () => {
  const appointments: Appointment[] = [
    {
      id: "ap1",
      client_id: "c1",
      service_id: SVC_A.id,
      date: "2026-10-05",
      time: "09:00",
      duration: 50,
      status: "Concluído",
    },
    {
      id: "ap2",
      client_id: "c2",
      service_id: SVC_A.id,
      date: "2026-11-10",
      time: "10:00",
      duration: 50,
      status: "Confirmado",
    },
    {
      id: "ap3",
      client_id: "c3",
      service_id: SVC_B.id,
      date: "2026-11-12",
      time: "14:00",
      duration: 60,
      status: "Concluído",
    },
    {
      id: "ap4",
      client_id: null,
      service_id: null,
      date: "2026-11-12",
      time: "16:00",
      duration: 60,
      status: "Bloqueado",
    },
    {
      id: "ap5",
      client_id: "c4",
      service_id: SVC_B.id,
      date: "2026-11-15",
      time: "11:00",
      duration: 60,
      status: "Cancelado",
    },
  ];

  const finances: Finance[] = [
    {
      id: "f1",
      description: "Receita Outubro",
      category: "Consultas",
      type: "Receita",
      amount: 200,
      date: "2026-10-05",
      status: "Pago",
      method: "Pix",
    },
    {
      id: "f2",
      description: "Receita Novembro",
      category: "Consultas",
      type: "Receita",
      amount: 500,
      date: "2026-11-12",
      status: "Pago",
      method: "Pix",
    },
    {
      id: "f3",
      description: "Despesa Operacional",
      category: "Estrutura",
      type: "Despesa",
      amount: 150,
      date: "2026-11-18",
      status: "Pago",
      method: "Transferência",
    },
  ];

  it("calcula KPIs consolidados ignorando bloqueios e cancelamentos", () => {
    const res = totals({
      finances,
      appointments,
      services: [SVC_A, SVC_B],
    });

    expect(res.totalAppointments).toBe(3);
    expect(res.completedAppointments).toBe(2);
    expect(res.upcomingAppointments).toBe(1);
    expect(res.revenue).toBe(700);
    expect(res.expenses).toBe(150);
    expect(res.netResult).toBe(550);
    expect(res.averageTicket).toBeCloseTo(700 / 3, 2);
    expect(res.monthly).toHaveLength(2);
    expect(res.monthly[0]?.monthKey).toBe("2026-10");
    expect(res.monthly[1]?.resultado).toBe(350);
  });

  it("recalcula KPIs e participação ao filtrar por uma especialidade específica", () => {
    const res = totals({
      finances,
      appointments,
      services: [SVC_A, SVC_B],
      filterServiceId: SVC_B.id,
    });

    expect(res.totalAppointments).toBe(1);
    expect(res.completedAppointments).toBe(1);
    expect(res.revenue).toBe(300);
    expect(res.averageTicket).toBe(300);
    expect(res.serviceSharePercent).toBeCloseTo((1 / 3) * 100, 1);
  });
});
