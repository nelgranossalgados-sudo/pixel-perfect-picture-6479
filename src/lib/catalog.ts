import { z } from "zod";
export const categories = [
  "Tortas salgadas",
  "Quiches",
  "Semifolhados",
  "Empadas, pastéis e outros",
];
export const variantSchema = z.object({
  name: z.string().min(1),
  price: z.number().int().nonnegative(),
});
export type Variant = z.infer<typeof variantSchema>;
export type Product = {
  id: string;
  name: string;
  description: string;
  category: string;
  variants: Variant[];
  active: boolean;
  image_url: string | null;
  video_url: string | null;
  illustrative: boolean;
  sort_order: number;
};
export type CartItem = {
  product_id: string;
  name: string;
  size: string;
  price: number;
  quantity: number;
};
export const money = (cents: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
export const subtotal = (items: CartItem[]) => items.reduce((n, i) => n + i.price * i.quantity, 0);
export const customerSchema = z
  .object({
    name: z.string().trim().min(2, "Informe seu nome."),
    phone: z
      .string()
      .refine((v) => v.replace(/\D/g, "").length >= 10, "Informe um telefone válido."),
    receiving: z.enum(["Entrega", "Retirada"]),
    city: z.string().max(100),
    neighborhood: z.string().max(100),
    street: z.string().max(150),
    number: z.string().max(30),
    complement: z.string().max(200),
    reference: z.string().max(200),
    date: z.string().min(1, "Escolha uma data."),
    time: z.string().min(1, "Escolha um horário."),
    preparation: z.enum(["Congelado", "Pronto para uso"]),
    payment: z.enum(["Pix", "Dinheiro"]),
    change: z.boolean(),
    change_for: z.string().max(30),
    notes: z.string().max(2000),
  })
  .superRefine((v, c) => {
    if (v.receiving === "Entrega")
      for (const key of ["city", "neighborhood", "street", "number"] as const)
        if (!v[key].trim())
          c.addIssue({ code: "custom", path: [key], message: "Preencha este campo para entrega." });
    if (
      v.payment === "Dinheiro" &&
      v.change &&
      (!Number(v.change_for.replace(",", ".")) || Number(v.change_for.replace(",", ".")) <= 0)
    )
      c.addIssue({
        code: "custom",
        path: ["change_for"],
        message: "Informe um valor válido para o troco.",
      });
  });
export type Customer = z.infer<typeof customerSchema>;
export const orderSchema = z.object({
  request_id: z.uuid(),
  customer: customerSchema,
  items: z
    .array(
      z.object({
        product_id: z.uuid(),
        size: z.string(),
        quantity: z.number().int().min(1).max(100000),
      }),
    )
    .min(1)
    .max(100),
});
export const statuses = ["Aguardando confirmação", "Confirmado", "Entregue", "Cancelado"] as const;
export const salesTotal = (orders: { status: string; subtotal: number }[]) =>
  orders.filter((o) => o.status === "Entregue").reduce((s, o) => s + o.subtotal, 0);
export function whatsappMessage(id: string, customer: Customer, items: CartItem[], pickup = "Rua Plácido de Castro, 50 — Caiúca, Caruaru–PE") {
  return `Olá, Nelgrano! Meu pedido #${id.slice(0, 8)}\n\n${items.map((i) => `${i.quantity} × ${i.name} (${i.size}) — ${money(i.price)} cada = ${money(i.quantity * i.price)}`).join("\n")}\n\nSubtotal: ${money(subtotal(items))}\nTaxa de entrega a combinar.\nNome: ${customer.name}\nTelefone: ${customer.phone}\n${customer.receiving}${customer.receiving === "Entrega" ? `: ${customer.street}, ${customer.number}, ${customer.neighborhood}, ${customer.city}; ${customer.complement}; referência: ${customer.reference}` : `: ${pickup}`}\nData: ${customer.date} às ${customer.time}\n${customer.preparation}\nPagamento: ${customer.payment}${customer.payment === "Dinheiro" && customer.change ? ` — troco para R$ ${customer.change_for}` : ""}\nObservações: ${customer.notes || "Nenhuma"}\nAguardo confirmação da equipe.`;
}
