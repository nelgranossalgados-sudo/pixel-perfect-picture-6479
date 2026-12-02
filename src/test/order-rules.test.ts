import { describe, it, expect } from "vitest";
import { subtotal, salesTotal, customerSchema, orderSchema } from "@/lib/catalog";
const customer = {
  name: "Maria Silva",
  phone: "81999998888",
  receiving: "Retirada" as const,
  city: "",
  neighborhood: "",
  street: "",
  number: "",
  complement: "",
  reference: "",
  date: "2026-12-02",
  time: "20:00",
  preparation: "Congelado" as const,
  payment: "Pix" as const,
  change: false,
  change_for: "",
  notes: "",
};
describe("Regras de pedidos Nelgrano", () => {
  it("calcula subtotal sem taxa de entrega", () =>
    expect(
      subtotal([
        { product_id: "p", name: "Carne de Sol na Nata", size: "Média", price: 12500, quantity: 2 },
        {
          product_id: "q",
          name: "Camarão Creme de Queijo",
          size: "Unidade",
          price: 935,
          quantity: 1,
        },
      ]),
    ).toBe(25935));
  it("não exige mínimo além de uma unidade", () =>
    expect(
      orderSchema.safeParse({
        request_id: "00000000-0000-4000-8000-000000000001",
        customer,
        items: [
          { product_id: "00000000-0000-4000-8000-000000000002", size: "Unidade", quantity: 1 },
        ],
      }).success,
    ).toBe(true));
  it("não bloqueia data ou horário mesmo dentro das 24 horas", () =>
    expect(customerSchema.safeParse(customer).success).toBe(true));
  it("exige endereço para entrega", () =>
    expect(customerSchema.safeParse({ ...customer, receiving: "Entrega" }).success).toBe(false));
  it("congelado e pronto usam mesmo preço", () => {
    const item = {
      product_id: "p",
      name: "Coxinha 150 g",
      size: "Unidade",
      price: 440,
      quantity: 1,
    };
    expect(subtotal([item])).toBe(440);
    expect(customerSchema.safeParse({ ...customer, preparation: "Pronto para uso" }).success).toBe(
      true,
    );
  });
  it("vendas incluem somente Entregue", () =>
    expect(
      salesTotal([
        { status: "Entregue", subtotal: 12500 },
        { status: "Confirmado", subtotal: 17000 },
        { status: "Cancelado", subtotal: 14000 },
        { status: "Aguardando confirmação", subtotal: 9500 },
      ]),
    ).toBe(12500));
  it("dinheiro com troco exige valor válido", () =>
    expect(
      customerSchema.safeParse({ ...customer, payment: "Dinheiro", change: true, change_for: "" })
        .success,
    ).toBe(false));
});
