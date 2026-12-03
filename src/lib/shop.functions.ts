import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database, Json } from "@/integrations/supabase/types";
import { businessSchema, pickupAddress } from "./business-settings";
import {
  orderSchema,
  variantSchema,
  subtotal,
  whatsappMessage,
  statuses,
  type CartItem,
  type Product,
} from "./catalog";

export const getCatalog = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const db = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
  const [p, s, b] = await Promise.all([
    db.from("products").select("*").eq("active", true).order("sort_order").limit(500),
    db.from("site_settings").select("*").eq("id", "holiday").single(),
    db.from("business_settings").select("*").eq("id", "main").single(),
  ]);
  if (p.error) throw new Error("Não foi possível carregar o cardápio.");
  const products = (p.data ?? []).map((p) => ({
    ...p,
    variants: z.array(variantSchema).parse(p.variants),
  }));
  // Private media are exposed only through short-lived URLs for active public products.
  const paths = products
    .flatMap((p) => [p.image_url, p.video_url])
    .filter((v): v is string => Boolean(v?.startsWith("storage:")))
    .map((v) => v.slice(8));
  if (paths.length) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.storage
      .from("product-media")
      .createSignedUrls(paths, 3600);
    const urls = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
    for (const p of products) {
      if (p.image_url?.startsWith("storage:")) p.image_url = urls.get(p.image_url.slice(8)) ?? null;
      if (p.video_url?.startsWith("storage:")) p.video_url = urls.get(p.video_url.slice(8)) ?? null;
    }
  }
  if (b.error) throw new Error("Não foi possível carregar as informações da empresa.");
  return { products, holiday: s.data, business: businessSchema.parse(b.data) };
});
export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((v: unknown) => orderSchema.parse(v))
  .handler(async ({ data }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const businessResult = await db.from("business_settings").select("*").eq("id", "main").single();
    if (businessResult.error) throw new Error("Não foi possível carregar os dados da empresa.");
    const business = businessSchema.parse(businessResult.data);
    const prior = await db
      .from("orders")
      .select("id,items,subtotal,webhook_status")
      .eq("id", data.request_id)
      .maybeSingle();
    if (prior.data) {
      const items = prior.data.items as unknown as CartItem[];
      return {
        id: prior.data.id,
        items,
        subtotal: prior.data.subtotal,
        notified: prior.data.webhook_status === "sent",
        message: whatsappMessage(prior.data.id, data.customer, items, pickupAddress(business)),
        whatsapp: business.whatsapp_number,
      };
    }
    const { data: products, error } = await db
      .from("products")
      .select("id,name,variants")
      .eq("active", true)
      .in(
        "id",
        data.items.map((i) => i.product_id),
      );
    if (error) throw new Error("Não foi possível conferir os preços. Tente novamente.");
    const items: CartItem[] = data.items.map((i) => {
      const p = products?.find((p) => p.id === i.product_id);
      const v = z
        .array(variantSchema)
        .parse(p?.variants ?? [])
        .find((v) => v.name === i.size);
      if (!p || !v) throw new Error("Um produto mudou. Atualize o cardápio.");
      return { ...i, name: p.name, price: v.price };
    });
    const total = subtotal(items);
    if (
      data.customer.payment === "Dinheiro" &&
      data.customer.change &&
      Number(data.customer.change_for.replace(",", ".")) * 100 < total
    )
      throw new Error("O valor para troco deve ser igual ou maior que o subtotal.");
    const payload = {
      identifier: data.request_id,
      items,
      subtotal: total / 100,
      subtotal_cents: total,
      customer: data.customer,
      status: "Aguardando confirmação",
    };
    const { error: save } = await db
      .from("orders")
      .insert({
        id: data.request_id,
        customer: data.customer as unknown as NonNullable<Json>,
        items: items as unknown as NonNullable<Json>,
        original_data: payload as unknown as NonNullable<Json>,
        subtotal: total,
      });
    if (save) throw new Error("Não foi possível salvar o pedido. Tente novamente.");
    let notified = false;
    let failure: string | null = null;
    try {
      const config = await db.from("private_settings").select("datacrazy_webhook_url").eq("id", "main").single();
      if (config.error || !config.data) throw new Error("Configuração indisponível");
      const webhook = safeWebhook(config.data.datacrazy_webhook_url);
      const response = await fetch(
        webhook,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(12000),
          redirect: "error",
        },
      );
      notified = response.ok;
      if (!response.ok) failure = `HTTP ${response.status}`;
    } catch {
      failure = "Falha de conexão ou tempo limite.";
    }
    await db
      .from("orders")
      .update({ webhook_status: notified ? "sent" : "failed", webhook_error: failure })
      .eq("id", data.request_id);
    return {
      id: data.request_id,
      items,
      subtotal: total,
      notified,
      message: whatsappMessage(data.request_id, data.customer, items, pickupAddress(business)),
      whatsapp: business.whatsapp_number,
    };
  });

function safeWebhook(value: string) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.hostname !== "api.datacrazy.io" || url.port || url.username || url.password) throw new Error("Use uma URL HTTPS da api.datacrazy.io.");
  return url.href;
}

export const saveBusinessSettings = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((v: unknown) => businessSchema.parse(v)).handler(async ({ data, context }) => {
  const r = await context.supabase.from("business_settings").update({ ...data, opening_hours: data.opening_hours as unknown as Json }).eq("id", "main").select("id").single();
  if (r.error) throw new Error("Não foi possível salvar as configurações.");
  return true;
});
export const saveWebhook = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((v: unknown) => z.object({ url: z.string().min(1) }).parse(v)).handler(async ({ data, context }) => {
  const url = safeWebhook(data.url);
  const r = await context.supabase.from("private_settings").update({ datacrazy_webhook_url: url }).eq("id", "main").select("id").single();
  if (r.error) throw new Error("Não foi possível salvar o webhook.");
  return true;
});
export const testWebhook = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (role.error || !role.data) throw new Error("Acesso não autorizado.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const config = await supabaseAdmin.from("private_settings").select("datacrazy_webhook_url").eq("id", "main").single();
  if (config.error || !config.data) throw new Error("Webhook não configurado.");
  try {
    const response = await fetch(safeWebhook(config.data.datacrazy_webhook_url), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "test", test: true, message: "TESTE de conexão do site Nelgrano — não é um pedido.", timestamp: new Date().toISOString() }), signal: AbortSignal.timeout(12000), redirect: "error" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return true;
  } catch { throw new Error("Falha ao enviar o teste. Verifique o webhook e tente novamente."); }
});
export const getAdminData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: role } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!role) throw new Error("Este e-mail não está autorizado a acessar o painel.");
    const [products, orders, settings, business] = await Promise.all([
      context.supabase.from("products").select("*").order("sort_order").limit(500),
      context.supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      context.supabase.from("site_settings").select("*").eq("id", "holiday").single(),
      context.supabase.from("business_settings").select("*").eq("id", "main").single(),
    ]);
    if (products.error || orders.error || business.error) throw new Error("Não foi possível carregar o painel.");
    return {
      products: (products.data ?? []).map((p) => ({
        ...p,
        variants: z.array(variantSchema).parse(p.variants),
      })),
      orders: orders.data ?? [],
      holiday: settings.data,
      business: businessSchema.parse(business.data),
    };
  });
export const saveProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        id: z.uuid().optional(),
        name: z.string().min(1),
        description: z.string(),
        category: z.string().min(1),
        variants: z.array(variantSchema).min(1),
        active: z.boolean(),
        image_url: z.string().nullable(),
        video_url: z.string().nullable(),
        illustrative: z.boolean(),
        sort_order: z.number().int(),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const { id, ...fields } = data;
    const row = id ? { ...fields, id } : fields;
    const result = await context.supabase.from("products").upsert(row);
    if (result.error) throw new Error("Não foi possível salvar o produto.");
    return true;
  });
export const saveHoliday = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z.object({ title: z.string().min(1), message: z.string(), active: z.boolean() }).parse(v),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase.from("site_settings").update(data).eq("id", "holiday");
    if (r.error) throw new Error("Não foi possível salvar o destaque.");
    return true;
  });
export const updateOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        id: z.uuid(),
        status: z.enum(statuses),
        items: z
          .array(
            z.object({
              product_id: z.uuid(),
              name: z.string().min(1),
              size: z.string(),
              price: z.number().int().nonnegative(),
              quantity: z.number().int().positive(),
            }),
          )
          .min(1),
      })
      .parse(v),
  )
  .handler(async ({ context, data }) => {
    const r = await context.supabase
      .from("orders")
      .update({
        items: data.items as unknown as NonNullable<Json>,
        status: data.status,
        subtotal: subtotal(data.items),
      })
      .eq("id", data.id)
      .select("id")
      .single();
    if (r.error) throw new Error("Não foi possível salvar a alteração.");
    return true;
  });
export const getHistory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.uuid().parse(v))
  .handler(async ({ context, data }) => {
    const r = await context.supabase
      .from("order_history")
      .select("*")
      .eq("order_id", data)
      .order("created_at", { ascending: false })
      .limit(100);
    if (r.error) throw new Error("Não foi possível carregar o histórico.");
    return r.data;
  });
