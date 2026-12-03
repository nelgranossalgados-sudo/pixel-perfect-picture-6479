import { useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  X,
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  MessageCircle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { customerSchema, money, subtotal, type Customer, type CartItem } from "@/lib/catalog";
import { placeOrder } from "@/lib/shop.functions";
import { hoursText, pickupAddress, type BusinessSettings } from "@/lib/business-settings";
const initial: Customer = {
  name: "",
  phone: "",
  receiving: "Retirada",
  city: "Caruaru",
  neighborhood: "",
  street: "",
  number: "",
  complement: "",
  reference: "",
  date: "",
  time: "",
  preparation: "Pronto para uso",
  payment: "Pix",
  change: false,
  change_for: "",
  notes: "",
};
export function OrderDrawer({
  business,
  items,
  setItems,
  onClose,
}: {
  business: BusinessSettings;
  items: CartItem[];
  setItems: (i: CartItem[]) => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState(0);
  const [customer, setCustomer] = useState(() => ({ ...initial, city: business.pickup_city }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Awaited<ReturnType<typeof placeOrder>> | null>(null);
  const [requestId] = useState(() => crypto.randomUUID());
  const submit = useServerFn(placeOrder);
  const change = (key: keyof Customer, value: string | boolean) =>
    setCustomer((v) => ({ ...v, [key]: value }));
  const field = (key: keyof Customer, label: string, type = "text", wide = false) => (
    <label className={`field ${wide ? "wide" : ""}`} key={key}>
      {label}
      <input
        type={type}
        value={String(customer[key])}
        onChange={(e) => change(key, e.target.value)}
        aria-invalid={Boolean(errors[key])}
      />
      {errors[key] && <span className="field-error">{errors[key]}</span>}
    </label>
  );
  const select = (key: keyof Customer, label: string, options: string[]) => (
    <label className="field">
      {label}
      <select value={String(customer[key])} onChange={(e) => change(key, e.target.value)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
  async function finish() {
    const parsed = customerSchema.safeParse(customer);
    if (!parsed.success) {
      const e: Record<string, string> = {};
      for (const i of parsed.error.issues) e[String(i.path[0])] = i.message;
      setErrors(e);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const r = await submit({
        data: {
          request_id: requestId,
          customer: parsed.data,
          items: items.map((i) => ({
            product_id: i.product_id,
            size: i.size,
            quantity: i.quantity,
          })),
        },
      });
      setResult(r);
      setItems([]);
      window.open(
        `https://wa.me/${r.whatsapp}?text=${encodeURIComponent(r.message)}`,
        "_blank",
        "noopener,noreferrer",
      );
    } catch (e) {
      setErrors({
        submit: e instanceof Error ? e.message : "Não foi possível salvar. Tente novamente.",
      });
    } finally {
      setBusy(false);
    }
  }
  function quantity(index: number, n: number) {
    setItems(items.flatMap((i, j) => (j === index ? (n > 0 ? [{ ...i, quantity: n }] : []) : [i])));
  }
  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="order-drawer" role="dialog" aria-modal="true" aria-label="Seu pedido">
        <header className="drawer-header">
          <h2>{result ? "Pedido registrado" : step ? "Seus dados" : "Seu pedido"}</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fechar pedido">
            <X />
          </Button>
        </header>
        <div className="drawer-content">
          {result ? (
            <div className="success-panel">
              <CheckCircle2 />
              <h2>Quase à mesa!</h2>
              <p>
                Pedido #{result.id.slice(0, 8)} salvo com status{" "}
                <strong>Aguardando confirmação</strong>.
              </p>
              <div className="notice">
                {result.notified
                  ? "O Data Crazy aceitou o envio dos dados. A confirmação do pedido será feita pela equipe."
                  : "Não conseguimos confirmar a notificação da equipe. Seu pedido está salvo; envie os detalhes pelo WhatsApp."}
              </div>
              <p>
                Toque em <strong>Enviar</strong> no WhatsApp. O pedido, a data e a disponibilidade
                dependem de confirmação da equipe.
              </p>
              <Button asChild size="lg">
                <a
                  href={`https://wa.me/${result.whatsapp}?text=${encodeURIComponent(result.message)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle />
                  Enviar pelo WhatsApp
                </a>
              </Button>
            </div>
          ) : !items.length ? (
            <div className="empty-cart">
              <ShoppingBag size={42} />
              <p>Seu pedido ainda está vazio.</p>
              <Button className="mt-6" onClick={onClose}>
                Escolher produtos
              </Button>
            </div>
          ) : (
            <>
              {step === 0 ? (
                <>
                  {items.map((i, index) => (
                    <div className="cart-line" key={`${i.product_id}-${i.size}`}>
                      <h3>{i.name}</h3>
                      <small>
                        {i.size} · {money(i.price)} cada
                      </small>
                      <div className="cart-line-actions">
                        <div className="stepper">
                          <Button
                            size="icon"
                            variant="outline"
                            aria-label={`Diminuir ${i.name}`}
                            onClick={() => quantity(index, i.quantity - 1)}
                          >
                            <Minus />
                          </Button>
                          <input
                            type="number"
                            min="1"
                            aria-label={`Quantidade de ${i.name}`}
                            value={i.quantity}
                            onChange={(e) =>
                              quantity(index, Math.max(1, Math.floor(Number(e.target.value))))
                            }
                          />
                          <Button
                            size="icon"
                            variant="outline"
                            aria-label={`Aumentar ${i.name}`}
                            onClick={() => quantity(index, i.quantity + 1)}
                          >
                            <Plus />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Remover ${i.name}`}
                            onClick={() => quantity(index, 0)}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                        <strong>{money(i.price * i.quantity)}</strong>
                      </div>
                    </div>
                  ))}
                  <div className="total-row">
                    <span>Subtotal dos produtos</span>
                    <span>{money(subtotal(items))}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Taxa de entrega a combinar, não incluída no subtotal.
                  </p>
                  <div className="notice">
                    Preços de atacado, sem quantidade mínima. Encomendas com pelo menos 24 horas de
                    antecedência.
                  </div>
                  <Button className="w-full h-12" onClick={() => setStep(1)}>
                    Continuar pedido
                    <ArrowRight />
                  </Button>
                </>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void finish();
                  }}
                  noValidate
                >
                  <Button type="button" variant="link" onClick={() => setStep(0)}>
                    ← Voltar aos produtos
                  </Button>
                  <h3 className="form-section">Quem vai saborear?</h3>
                  <div className="form-grid">
                    {field("name", "Nome completo", "text", true)}
                    {field("phone", "Telefone / WhatsApp", "tel", true)}
                    {select("receiving", "Como deseja receber?", ["Retirada", "Entrega"])}
                    {select("preparation", "Como deseja o pedido?", [
                      "Pronto para uso",
                      "Congelado",
                    ])}
                    {customer.receiving === "Entrega" ? (
                      <>
                        {field("city", "Cidade")}
                        {field("neighborhood", "Bairro")}
                        {field("street", "Rua", "text", true)}
                        {field("number", "Número")}
                        {field("complement", "Complemento")}
                        {field("reference", "Ponto de referência", "text", true)}
                      </>
                    ) : (
                      <div className="notice col-span-2">
                        Retirada: {pickupAddress(business)}.
                      </div>
                    )}
                    {field("date", "Data desejada", "date")}
                    {field("time", "Horário desejado", "time")}
                  </div>
                  <div className="notice">
                    Encomendas com pelo menos 24 horas de antecedência. Atendimento: {hoursText(business)}. Datas e horários serão combinados com a equipe;
                    disponibilidade em feriados sob confirmação. Congelado e pronto têm os mesmos
                    preços e prazo.
                  </div>
                  <h3 className="form-section">Pagamento e detalhes</h3>
                  <div className="form-grid">
                    {select("payment", "Forma de pagamento", ["Pix", "Dinheiro"])}
                    {customer.payment === "Dinheiro" && (
                      <label className="field">
                        Precisa de troco?
                        <select
                          value={customer.change ? "Sim" : "Não"}
                          onChange={(e) => change("change", e.target.value === "Sim")}
                        >
                          <option>Não</option>
                          <option>Sim</option>
                        </select>
                      </label>
                    )}
                    {customer.payment === "Dinheiro" &&
                      customer.change &&
                      field("change_for", "Troco para quanto? (R$)", "text", true)}
                    <label className="field wide">
                      Observações (opcional)
                      <textarea
                        rows={3}
                        value={customer.notes}
                        onChange={(e) => change("notes", e.target.value)}
                        placeholder="Algum item precisa de uma condição diferente?"
                      />
                    </label>
                  </div>
                  <div className="total-row">
                    <span>Subtotal</span>
                    <span>{money(subtotal(items))}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Entrega a combinar. Chave Pix confirmada no WhatsApp.
                  </p>
                  {errors["submit"] && (
                    <p role="alert" className="field-error my-4">
                      {errors["submit"]}
                    </p>
                  )}
                  <Button type="submit" disabled={busy} className="w-full h-12 mt-6">
                    <MessageCircle />
                    {busy ? "Salvando pedido…" : "Finalizar e abrir WhatsApp"}
                  </Button>
                  <p className="text-xs text-muted-foreground text-center mt-3">
                    Você ainda precisa tocar em “Enviar” no WhatsApp.
                  </p>
                </form>
              )}
            </>
          )}
        </div>
      </aside>
    </>
  );
}
