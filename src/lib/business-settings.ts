import { z } from "zod";

export const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
export const dayLabels = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado", "Domingo"];
const hoursSchema = z.object({ day: z.enum(days), open: z.boolean(), opens_at: z.string().nullable(), closes_at: z.string().nullable() }).refine((h) => !h.open || (!!h.opens_at && !!h.closes_at && /^([01]\d|2[0-3]):[0-5]\d$/.test(h.opens_at) && /^([01]\d|2[0-3]):[0-5]\d$/.test(h.closes_at) && h.opens_at < h.closes_at), "Informe horários válidos de abertura e fechamento.");
export const businessSchema = z.object({
  instagram_handle: z.string().trim().min(1).max(100), instagram_url: z.url().refine((s) => { try { return new URL(s).protocol === "https:"; } catch { return false; } }),
  whatsapp_number: z.string().regex(/^\d{12,13}$/), pickup_street: z.string().trim().min(1).max(150), pickup_number: z.string().trim().min(1).max(30), pickup_complement: z.string().max(150), pickup_neighborhood: z.string().trim().min(1).max(100), pickup_city: z.string().trim().min(1).max(100), pickup_state: z.string().regex(/^[A-Z]{2}$/),
  opening_hours: z.array(hoursSchema).length(7).refine((h) => h.every((x, i) => x.day === days[i]), "Informe todos os dias na ordem correta."),
});
export type BusinessSettings = z.infer<typeof businessSchema>;
export function pickupAddress(s: BusinessSettings) { return `${s.pickup_street}, ${s.pickup_number}${s.pickup_complement ? `, ${s.pickup_complement}` : ""} — ${s.pickup_neighborhood}, ${s.pickup_city}–${s.pickup_state}`; }
export function hoursText(s: BusinessSettings) { return s.opening_hours.map((h, i) => `${dayLabels[i]}: ${h.open ? `${h.opens_at} às ${h.closes_at}` : "fechado"}`).join(" · "); }
