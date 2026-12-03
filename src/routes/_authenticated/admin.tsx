import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Plus, Pencil, X, LogOut, Trash2, Upload, Check, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  getAdminData,
  saveProduct,
  saveHoliday,
  updateOrder,
  getHistory,
  saveBusinessSettings, saveWebhook, testWebhook,
} from "@/lib/shop.functions";
import { businessSchema, dayLabels, type BusinessSettings } from "@/lib/business-settings";
import {
  money,
  subtotal,
  statuses,
  categories,
  type Product,
  type CartItem,
  type Customer,
} from "@/lib/catalog";
import type { Json } from "@/integrations/supabase/types";
const adminQuery = queryOptions({ queryKey: ["admin"], queryFn: () => getAdminData() });
export const Route = createFileRoute("/_authenticated/admin")({
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQuery),
  head: () => ({
    meta: [
      { title: "Painel da equipe — Nelgrano" },
      { name: "description", content: "Gestão privada de produtos e pedidos da Nelgrano." },
      { property: "og:title", content: "Painel Nelgrano" },
      { property: "og:description", content: "Cardápio, encomendas e resultados da equipe." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: ({ error }) => (
    <main className="auth-page">
      <div className="auth-box">
        <h1>Acesso reservado</h1>
        <p>{error instanceof Error ? error.message : "Não foi possível abrir o painel."}</p>
        <Button onClick={() => void supabase.auth.signOut()}>Sair</Button>
        <Link to="/" className="block mt-5">
          Voltar ao cardápio
        </Link>
      </div>
    </main>
  ),
  component: Admin,
});
type Order = Awaited<ReturnType<typeof getAdminData>>["orders"][number];
function BusinessEditor({ initial, onSaved }: { initial: BusinessSettings; onSaved: () => Promise<void> }) {
  const [settings, setSettings] = useState(initial);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const save = useServerFn(saveBusinessSettings);
  const saveUrl = useServerFn(saveWebhook);
  const sendTest = useServerFn(testWebhook);
  const fields = [
    ["instagram_handle", "Instagram (@)"], ["instagram_url", "Link do Instagram"], ["whatsapp_number", "WhatsApp (DDI e DDD, somente números)"],
    ["pickup_street", "Rua"], ["pickup_number", "Número"], ["pickup_complement", "Complemento"], ["pickup_neighborhood", "Bairro"], ["pickup_city", "Cidade"], ["pickup_state", "Estado (UF)"],
  ] as const;
  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    try { await action(); toast.success(success); } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível concluir a operação."); } finally { setBusy(false); }
  }
  return <section className="space-y-6 max-w-3xl">
    <h2>Configurações da empresa</h2>
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { const parsed = businessSchema.safeParse(settings); if (!parsed.success) throw new Error("Confira os campos e horários informados."); await save({ data: parsed.data }); await onSaved(); }, "Configurações salvas."); }}>
      <div className="form-grid">{fields.map(([key, label]) => <label className="field" key={key}>{label}<input value={settings[key]} onChange={(e) => setSettings({ ...settings, [key]: key === "pickup_state" ? e.target.value.toUpperCase() : e.target.value })} required={key !== "pickup_complement"} /></label>)}</div>
      <h3>Horário de funcionamento</h3>
      {settings.opening_hours.map((h, i) => <div key={h.day} className="flex flex-wrap items-center gap-3">
        <label className="min-w-32"><input type="checkbox" checked={h.open} onChange={(e) => setSettings({ ...settings, opening_hours: settings.opening_hours.map((x, n) => n === i ? { ...x, open: e.target.checked, opens_at: e.target.checked ? x.opens_at ?? "08:00" : null, closes_at: e.target.checked ? x.closes_at ?? "17:00" : null } : x) })} /> {dayLabels[i]}</label>
        {h.open && <><label>Abre <input type="time" value={h.opens_at ?? ""} required onChange={(e) => setSettings({ ...settings, opening_hours: settings.opening_hours.map((x, n) => n === i ? { ...x, opens_at: e.target.value } : x) })} /></label><label>Fecha <input type="time" value={h.closes_at ?? ""} required onChange={(e) => setSettings({ ...settings, opening_hours: settings.opening_hours.map((x, n) => n === i ? { ...x, closes_at: e.target.value } : x) })} /></label></>}
      </div>)}
      <Button type="submit" disabled={busy}>Salvar dados da empresa</Button>
    </form>
    <div className="space-y-3 border-t pt-6"><h3>Integração Data Crazy</h3><p>A URL atual é mantida no servidor. Informe uma nova URL somente para substituí-la.</p>
      <label className="field">Nova URL do webhook<input type="password" value={url} onChange={(e) => setUrl(e.target.value)} autoComplete="off" placeholder="https://api.datacrazy.io/..." /></label>
      <div className="flex flex-wrap gap-2"><Button type="button" disabled={busy || !url} onClick={() => void run(async () => { await saveUrl({ data: { url } }); setUrl(""); }, "Webhook atualizado.")}>Salvar nova URL</Button>
      <Button type="button" variant="outline" disabled={busy} onClick={() => void run(() => sendTest(), "Teste aceito pelo Data Crazy. Confira a notificação.")}>Enviar teste do webhook salvo</Button></div>
      <p>O teste envia uma mensagem identificada como teste e não cria pedido no site.</p>
    </div>
  </section>;
}
type Summary = {
  count: number;
  sales: number;
  confirmed: number;
  waiting: number;
  by_status: { status: string; count: number; value: number }[];
  top_products: { name: string; quantity: number }[];
};
function Admin() {
  const { data } = useSuspenseQuery(adminQuery);
  const queryClient = useQueryClient();
  const router = useRouter();
  const [tab, setTab] = useState("Visão geral");
  const [product, setProduct] = useState<Product | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [page, setPage] = useState(0);
  const [from, setFrom] = useState("2026-01-01");
  const [to, setTo] = useState("");
  const saveP = useServerFn(saveProduct);
  const saveH = useServerFn(saveHoliday);
  const saveO = useServerFn(updateOrder);
  const summary = useQuery({
    queryKey: ["summary", from, to],
    queryFn: async () => {
      const r = await supabase.rpc("order_summary", {
        _from: new Date(from || "2020-01-01").toISOString(),
        _to: to
          ? new Date(new Date(to).getTime() + 86400000).toISOString()
          : "2100-01-01T00:00:00Z",
      });
      if (r.error) throw r.error;
      return r.data as unknown as Summary;
    },
  });
  const ordersQuery = useQuery({
    queryKey: ["orders-page", page, statusFilter],
    queryFn: async () => {
      let q = supabase
        .from("orders")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(page * 25, page * 25 + 24);
      if (statusFilter !== "Todos") q = q.eq("status", statusFilter);
      const r = await q;
      if (r.error) throw r.error;
      return { orders: r.data, count: r.count ?? 0 };
    },
  });
  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin"] }),
      queryClient.invalidateQueries({ queryKey: ["catalog"] }),
      queryClient.invalidateQueries({ queryKey: ["summary"] }),
      queryClient.invalidateQueries({ queryKey: ["orders-page"] }),
    ]);
  }
  return (
    <main className="admin-page">
      <header className="admin-nav">
        <div>
          <Link to="/" className="wordmark text-primary">
            NELGRANO
          </Link>
          <p className="text-muted-foreground text-xs mt-2">Área da equipe</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/">Ver catálogo</Link>
          </Button>
          <Button
            variant="ghost"
            title="Atualizar painel"
            size="icon"
            onClick={() => void refresh()}
          >
            <RefreshCw />
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              await supabase.auth.signOut();
              void router.navigate({ to: "/auth" });
            }}
          >
            <LogOut />
            Sair
          </Button>
        </div>
      </header>
      <h1 className="text-4xl">Cuidando de cada encomenda.</h1>
      <div className="admin-tabs">
        {["Visão geral", "Pedidos", "Cardápio", "Destaque de festas", "Configurações"].map((t) => (
          <Button key={t} variant={tab === t ? "default" : "ghost"} onClick={() => setTab(t)}>
            {t}
          </Button>
        ))}
      </div>
      {tab === "Visão geral" && (
        <>
          <div className="flex flex-wrap gap-4 mb-5">
            <label className="field">
              De
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="field">
              Até
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
          {summary.error ? (
            <p className="field-error">Não foi possível carregar os resultados.</p>
          ) : (
            <>
              <div className="stat-grid">
                <div className="stat">
                  <small>Total de pedidos</small>
                  <strong>{summary.data?.count ?? "—"}</strong>
                </div>
                <div className="stat">
                  <small>Vendas · entregues</small>
                  <strong>{money(summary.data?.sales ?? 0)}</strong>
                </div>
                <div className="stat">
                  <small>Pedidos confirmados</small>
                  <strong>{money(summary.data?.confirmed ?? 0)}</strong>
                </div>
                <div className="stat">
                  <small>Aguardando confirmação</small>
                  <strong>{summary.data?.waiting ?? "—"}</strong>
                </div>
              </div>
              <h2 className="text-2xl mb-4">Valores por status</h2>
              <div className="admin-scroll">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>Pedidos</th>
                      <th>Valor dos produtos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.data?.by_status.map((s) => (
                      <tr key={s.status}>
                        <td>{s.status}</td>
                        <td>{s.count}</td>
                        <td>{money(s.value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="notice">
                Somente pedidos entregues entram nas vendas. Confirmados são exibidos separadamente;
                cancelados não entram no total.
              </p>
              <h2 className="text-2xl my-4">Produtos mais vendidos</h2>
              {summary.data?.top_products.length ? (
                summary.data.top_products.map((p) => (
                  <div key={p.name} className="flex justify-between border-b py-3">
                    <span>{p.name}</span>
                    <strong>{p.quantity} unidades</strong>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground py-5">
                  Ainda não há pedidos entregues neste período.
                </p>
              )}
              <h2 className="text-2xl my-4">Pedidos recentes</h2>
              <OrdersTable orders={data.orders.slice(0, 5)} onSelect={setOrder} />
            </>
          )}
        </>
      )}
      {tab === "Pedidos" && (
        <>
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-2xl">Encomendas</h2>
            <label className="field">
              Status
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(0);
                }}
              >
                {["Todos", ...statuses].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
          {ordersQuery.error ? (
            <p className="field-error">Não foi possível carregar os pedidos.</p>
          ) : (
            <OrdersTable orders={ordersQuery.data?.orders ?? []} onSelect={setOrder} />
          )}
          <div className="flex justify-end gap-3 mt-5">
            <Button variant="outline" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
              Anterior
            </Button>
            <span className="py-2">Página {page + 1}</span>
            <Button
              variant="outline"
              disabled={(page + 1) * 25 >= (ordersQuery.data?.count ?? 0)}
              onClick={() => setPage((p) => p + 1)}
            >
              Próxima
            </Button>
          </div>
        </>
      )}
      {tab === "Cardápio" && (
        <>
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-2xl">Produtos ({data.products.length})</h2>
            <Button
              onClick={() =>
                setProduct({
                  id: "",
                  name: "",
                  description: "",
                  category: "Tortas salgadas",
                  variants: [
                    { name: "Média", price: 0 },
                    { name: "Grande", price: 0 },
                  ],
                  active: true,
                  image_url: null,
                  video_url: null,
                  illustrative: false,
                  sort_order: 100,
                })
              }
            >
              <Plus />
              Novo produto
            </Button>
          </div>
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Categoria</th>
                  <th>Preços</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.products.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{p.category}</td>
                    <td>{p.variants.map((v) => `${v.name}: ${money(v.price)}`).join(" / ")}</td>
                    <td>
                      <span className="status-badge">{p.active ? "Ativo" : "Inativo"}</span>
                    </td>
                    <td>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Editar ${p.name}`}
                        onClick={() => setProduct(p)}
                      >
                        <Pencil />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {tab === "Destaque de festas" && data.holiday && (
        <HolidayEditor
          holiday={data.holiday}
          onSave={async (v) => {
            await saveH({ data: v });
            await refresh();
            toast.success("Destaque atualizado.");
          }}
        />
      )}
      {tab === "Configurações" && <BusinessEditor initial={data.business} onSaved={refresh} />}
      {product && (
        <ProductEditor
          product={product}
          onClose={() => setProduct(null)}
          onSave={async (p) => {
            const { id, ...rest } = p;
            await saveP({ data: id ? { ...rest, id } : rest });
            setProduct(null);
            await refresh();
            toast.success("Produto salvo.");
          }}
        />
      )}
      {order && (
        <OrderEditor
          order={order}
          products={data.products}
          onClose={() => setOrder(null)}
          onSave={async (items, status) => {
            await saveO({ data: { id: order.id, items, status } });
            setOrder(null);
            await refresh();
            toast.success("Pedido atualizado.");
          }}
        />
      )}
    </main>
  );
}
function OrdersTable({ orders, onSelect }: { orders: Order[]; onSelect: (o: Order) => void }) {
  return (
    <div className="admin-scroll">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Pedido</th>
            <th>Cliente</th>
            <th>Data</th>
            <th>Subtotal</th>
            <th>Status</th>
            <th>Notificação</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>#{o.id.slice(0, 8)}</td>
              <td>{(o.customer as unknown as Customer).name}</td>
              <td>{new Date(o.created_at).toLocaleDateString("pt-BR")}</td>
              <td>{money(o.subtotal)}</td>
              <td>
                <span className="status-badge">{o.status}</span>
              </td>
              <td>
                {o.webhook_status === "sent"
                  ? "Aceita pelo Data Crazy"
                  : o.webhook_status === "failed"
                    ? "Falhou"
                    : "Pendente"}
              </td>
              <td>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Abrir pedido ${o.id.slice(0, 8)}`}
                  onClick={() => onSelect(o)}
                >
                  <Pencil />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!orders.length && (
        <p className="py-8 text-center text-muted-foreground">Nenhuma encomenda por aqui ainda.</p>
      )}
    </div>
  );
}
function ProductEditor({
  product,
  onClose,
  onSave,
}: {
  product: Product;
  onClose: () => void;
  onSave: (p: Product) => Promise<void>;
}) {
  const [p, setP] = useState(product);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(file: File | undefined, key: "image_url" | "video_url") {
    if (!file) return;
    setBusy(true);
    try {
      const path = `${crypto.randomUUID()}.${file.name.split(".").pop()}`;
      const r = await supabase.storage.from("product-media").upload(path, file);
      if (r.error) throw r.error;
      setP((v) => ({
        ...v,
        [key]: `storage:${path}`,
        ...(key === "image_url" ? { illustrative: false } : {}),
      }));
    } catch {
      setError("Não foi possível enviar o arquivo. Limite: 50 MB; use imagem, MP4 ou WebM.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="modal-wrap">
      <form
        className="editor"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await onSave(p);
          } catch {
            setError("Não foi possível salvar. Confira os dados.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="flex justify-between">
          <h2>{p.id ? "Editar produto" : "Novo produto"}</h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Fechar editor"
          >
            <X />
          </Button>
        </div>
        <label className="field">
          Nome
          <input required value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
        </label>
        <label className="field" htmlFor="product-description">
          Descrição
          <textarea
            id="product-description"
            value={p.description}
            onChange={(e) => setP({ ...p, description: e.target.value })}
          />
        </label>
        <label className="field">
          Categoria
          <select value={p.category} onChange={(e) => setP({ ...p, category: e.target.value })}>
            {Array.from(new Set([...categories, p.category])).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Nova categoria
          <input
            placeholder="Digite para alterar a categoria"
            onChange={(e) => {
              if (e.target.value) setP((v) => ({ ...v, category: e.target.value }));
            }}
          />
        </label>
        <h3 className="form-section">Tamanhos e preços</h3>
        {p.variants.map((v, i) => (
          <div key={i} className="flex gap-3 items-end">
            <label className="field flex-1">
              Tamanho
              <input
                required
                value={v.name}
                onChange={(e) =>
                  setP({
                    ...p,
                    variants: p.variants.map((v, j) =>
                      j === i ? { ...v, name: e.target.value } : v,
                    ),
                  })
                }
              />
            </label>
            <label className="field flex-1">
              Preço (R$)
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={v.price / 100}
                onChange={(e) =>
                  setP({
                    ...p,
                    variants: p.variants.map((v, j) =>
                      j === i ? { ...v, price: Math.round(Number(e.target.value) * 100) } : v,
                    ),
                  })
                }
              />
            </label>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={p.variants.length === 1}
              className="mb-3"
              onClick={() => setP({ ...p, variants: p.variants.filter((_, j) => j !== i) })}
              aria-label="Remover tamanho"
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() => setP({ ...p, variants: [...p.variants, { name: "Unidade", price: 0 }] })}
        >
          <Plus />
          Adicionar tamanho
        </Button>
        <h3 className="form-section">Fotos e vídeos</h3>
        {(["image_url", "video_url"] as const).map((key) => (
          <div key={key} className="mb-4">
            <label className="field">
              {key === "image_url" ? "Foto do produto" : "Vídeo do produto"}
              <input
                type="file"
                accept={key === "image_url" ? "image/*" : "video/mp4,video/webm"}
                onChange={(e) => void upload(e.target.files?.[0], key)}
              />
            </label>
            {p[key] && (
              <div className="flex gap-2 items-center text-xs">
                <span>Arquivo adicionado</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setP({ ...p, [key]: null })}
                >
                  <Trash2 />
                  Remover
                </Button>
              </div>
            )}
          </div>
        ))}
        <label className="flex gap-2 my-3">
          <input
            type="checkbox"
            checked={p.illustrative}
            onChange={(e) => setP({ ...p, illustrative: e.target.checked })}
          />
          Imagem ilustrativa
        </label>
        <label className="flex gap-2 my-3">
          <input
            type="checkbox"
            checked={p.active}
            onChange={(e) => setP({ ...p, active: e.target.checked })}
          />
          Produto ativo no catálogo
        </label>
        {error && <p className="field-error">{error}</p>}
        <div className="editor-actions">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={busy}>
            <Check />
            {busy ? "Aguarde…" : "Salvar produto"}
          </Button>
        </div>
      </form>
    </div>
  );
}
function HolidayEditor({
  holiday,
  onSave,
}: {
  holiday: { title: string; message: string; active: boolean };
  onSave: (v: { title: string; message: string; active: boolean }) => Promise<void>;
}) {
  const [v, setV] = useState(holiday);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="max-w-2xl"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await onSave(v);
        } catch {
          toast.error("Não foi possível salvar o destaque.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="text-3xl mb-5">Natal & Réveillon</h2>
      <label className="field mb-4">
        Título
        <input required value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
      </label>
      <label className="field mb-4">
        Mensagem
        <textarea
          rows={4}
          value={v.message}
          onChange={(e) => setV({ ...v, message: e.target.value })}
        />
      </label>
      <label className="flex gap-2 my-5">
        <input
          type="checkbox"
          checked={v.active}
          onChange={(e) => setV({ ...v, active: e.target.checked })}
        />
        Exibir destaque no catálogo
      </label>
      <Button disabled={busy}>
        <Check />
        Salvar destaque
      </Button>
    </form>
  );
}
function OrderEditor({
  order,
  products,
  onClose,
  onSave,
}: {
  order: Order;
  products: Product[];
  onClose: () => void;
  onSave: (items: CartItem[], status: (typeof statuses)[number]) => Promise<void>;
}) {
  const [items, setItems] = useState(order.items as unknown as CartItem[]);
  const [status, setStatus] = useState<(typeof statuses)[number]>(
    statuses.find((s) => s === order.status) ?? "Aguardando confirmação",
  );
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<Json | null>(null);
  const [newItem, setNewItem] = useState("");
  const historyFn = useServerFn(getHistory);
  const c = order.customer as unknown as Customer;
  return (
    <div className="modal-wrap">
      <div className="editor">
        <div className="flex justify-between">
          <h2>Pedido #{order.id.slice(0, 8)}</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fechar pedido">
            <X />
          </Button>
        </div>
        <h3 className="text-lg font-semibold">{c.name}</h3>
        <p className="text-xs my-2">
          {c.phone} · {c.receiving} · {c.date} às {c.time}
        </p>
        {c.receiving === "Entrega" && (
          <p className="text-xs my-2">
            {c.street}, {c.number} · {c.neighborhood} · {c.city}
            <br />
            {c.complement} · {c.reference}
          </p>
        )}
        <p className="text-xs my-2">
          {c.preparation} · {c.payment}
          {c.change ? ` · Troco para ${c.change_for}` : ""}
        </p>
        <p className="notice">{c.notes || "Sem observações."}</p>
        <p className="text-xs">
          Notificação: {order.webhook_status}
          {order.webhook_error ? ` — ${order.webhook_error}` : ""}
        </p>
        <label className="field mt-5">
          Status
          <select
            value={status}
            onChange={(e) =>
              setStatus(statuses.find((s) => s === e.target.value) ?? "Aguardando confirmação")
            }
          >
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {items.map((i, index) => (
          <div className="cart-line" key={index}>
            <h3>
              {i.name} · {i.size}
            </h3>
            <div className="flex gap-3 items-center mt-2">
              <label className="field">
                Quantidade
                <input
                  type="number"
                  min="1"
                  value={i.quantity}
                  onChange={(e) =>
                    setItems(
                      items.map((v, j) =>
                        j === index
                          ? { ...v, quantity: Math.max(1, Math.floor(Number(e.target.value))) }
                          : v,
                      ),
                    )
                  }
                />
              </label>
              <label className="field">
                Preço unitário (R$)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={i.price / 100}
                  onChange={(e) =>
                    setItems(
                      items.map((v, j) =>
                        j === index ? { ...v, price: Math.round(Number(e.target.value) * 100) } : v,
                      ),
                    )
                  }
                />
              </label>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remover ${i.name}`}
                onClick={() => setItems(items.filter((_, j) => j !== index))}
              >
                <Trash2 />
              </Button>
            </div>
          </div>
        ))}
        <label className="field mt-4">
          Adicionar produto
          <select value={newItem} onChange={(e) => setNewItem(e.target.value)}>
            <option value="">Selecione produto e tamanho</option>
            {products.flatMap((p) =>
              p.variants.map((v) => (
                <option key={`${p.id}-${v.name}`} value={`${p.id}|${v.name}`}>
                  {p.name} · {v.name} · {money(v.price)}
                </option>
              )),
            )}
          </select>
        </label>
        <Button
          variant="outline"
          disabled={!newItem}
          onClick={() => {
            const [id, size] = newItem.split("|");
            const p = products.find((p) => p.id === id);
            const v = p?.variants.find((v) => v.name === size);
            if (p && v) {
              setItems([
                ...items,
                { product_id: p.id, name: p.name, size: v.name, price: v.price, quantity: 1 },
              ]);
              setNewItem("");
            }
          }}
        >
          <Plus />
          Adicionar item
        </Button>
        <div className="total-row">
          <span>Subtotal</span>
          <span>{money(subtotal(items))}</span>
        </div>
        <div className="notice">
          Combine as mudanças manualmente com o cliente no WhatsApp. Nenhuma mensagem automática
          será enviada.
        </div>
        <Button
          variant="outline"
          onClick={async () => {
            try {
              setHistory((await historyFn({ data: order.id })) as unknown as Json);
            } catch {
              toast.error("Não foi possível abrir o histórico.");
            }
          }}
        >
          Ver original e histórico
        </Button>
        {history !== null && (
          <details open className="mt-4">
            <summary>Dados originais e alterações</summary>
            <pre className="text-xs overflow-auto max-h-72 p-3 bg-secondary">
              {JSON.stringify({ original: order.original_data, history }, null, 2)}
            </pre>
          </details>
        )}
        <div className="editor-actions">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          <Button
            disabled={busy || !items.length}
            onClick={async () => {
              setBusy(true);
              try {
                await onSave(items, status);
              } catch {
                toast.error("Não foi possível salvar o pedido.");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Salvando…" : "Salvar alterações"}
          </Button>
        </div>
      </div>
    </div>
  );
}
