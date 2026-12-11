export type AppointmentStatus =
  "Pendente" | "Confirmado" | "Concluído" | "Cancelado" | "Não compareceu" | "Bloqueado";

export type FinanceType = "Receita" | "Despesa";
export type FinanceStatus = "Pago" | "Pendente";
export type PostStatus = "Rascunho" | "Publicado";

export interface Service {
  id: string;
  name: string;
  description: string;
  duration: number;
  price: number;
  active: boolean;
  audience: string;
  available_days: string;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  birth_date: string | null;
  created_at?: string;
}

export interface Appointment {
  id: string;
  client_id: string | null;
  service_id: string | null;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  duration: number;
  status: AppointmentStatus;
  notes?: string;
  created_at?: string;
}

export interface Finance {
  id: string;
  description: string;
  category: string;
  type: FinanceType;
  amount: number;
  date: string; // YYYY-MM-DD
  status: FinanceStatus;
  method: string;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  category: string;
  cover_url: string;
  cover_signed_url?: string;
  status: PostStatus;
  published_at: string | null;
}

export interface Settings {
  id: number;
  name: string;
  whatsapp: string;
  phone: string;
  address: string;
  instagram: string;
  hours: string;
  bio: string;
  start_hour: number;
  end_hour: number;
  available_days: string;
}

export interface Testimonial {
  id: string;
  author: string;
  serviceLabel: string;
  quote: string;
  rating: number;
}

export interface SiteData {
  services: Service[];
  clients: Client[];
  appointments: Appointment[];
  finances: Finance[];
  posts: Post[];
  settings: Settings;
  testimonials: Testimonial[];
  isManager: boolean;
  supabaseConfigured: boolean;
}

export interface SessionRoleResult {
  authenticated: boolean;
  isManager: boolean;
  userId: string | null;
  email: string | null;
  supabaseConfigured: boolean;
}

export interface BookingResult {
  appointment_id: string;
  client_id: string;
  service_id: string;
  service_name: string;
  date: string;
  time: string;
  duration: number;
  status: AppointmentStatus;
}

export type AdminEntity =
  "services" | "clients" | "appointments" | "finances" | "posts" | "settings";

export const DEFAULT_SETTINGS: Settings = {
  id: 1,
  name: "Psicologia Moderna",
  whatsapp: "",
  phone: "",
  address: "",
  instagram: "",
  hours: "",
  bio: "",
  start_hour: 8,
  end_hour: 19,
  available_days: "1,2,3,4,5",
};

export const EMPTY_SITE_DATA: SiteData = {
  services: [],
  clients: [],
  appointments: [],
  finances: [],
  posts: [],
  settings: DEFAULT_SETTINGS,
  testimonials: [],
  isManager: false,
  supabaseConfigured: false,
};
