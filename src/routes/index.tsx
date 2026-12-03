import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ShoppingBag,
  Clock3,
  Truck,
  Snowflake,
  HeartHandshake,
  Sparkles,
  Search,
  MessageCircle,
  Instagram,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product-card";
import { OrderDrawer } from "@/components/order-drawer";
import { getCatalog } from "@/lib/shop.functions";
import { categories, type CartItem } from "@/lib/catalog";
import { pickupAddress, hoursText } from "@/lib/business-settings";
import hero from "@/assets/hero.asset.json";
const catalogQuery = queryOptions({
  queryKey: ["catalog"],
  queryFn: () => getCatalog(),
  staleTime: 60000,
});
export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  head: () => ({
    meta: [
      { title: "Nelgrano — Tortas e salgados artesanais em Caruaru" },
      {
        name: "description",
        content:
          "Monte sua encomenda de tortas, quiches e salgados artesanais com preços de atacado. Entrega e retirada em Caruaru–PE.",
      },
      { property: "og:title", content: "Nelgrano — Tortas e salgados artesanais" },
      {
        property: "og:description",
        content:
          "Receitas artesanais para reunir quem você ama. Encomende para sua festa ou revenda em Caruaru.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: hero.url },
      { name: "twitter:image", content: hero.url },
    ],
  }),
  component: Home,
});
function Home() {
  const { data } = useSuspenseQuery(catalogQuery);
  const business = data.business;
  const [category, setCategory] = useState("Tortas salgadas");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<CartItem[]>([]);
  const [open, setOpen] = useState(false);
  const products = data.products.filter(
    (p) =>
      (!search ? p.category === category : true) &&
      p.name.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")),
  );
  const count = items.reduce((n, i) => n + i.quantity, 0);
  function add(item: CartItem) {
    setItems((prev) => {
      const found = prev.find((i) => i.product_id === item.product_id && i.size === item.size);
      return found
        ? prev.map((i) => (i === found ? { ...i, quantity: Math.min(100000, i.quantity + item.quantity) } : i))
        : [...prev, item];
    });
  }
  function scrollMenu() {
    document.getElementById("cardapio")?.scrollIntoView({ behavior: "smooth" });
  }
  return (
    <>
      <div className="announcement">
        Feito com carinho, servido com sabor. Encomendas com 24h de antecedência.
      </div>
      <header className="container-wide nav">
        <Link to="/" className="wordmark text-primary">
          NELGRANO<small>Tortas e salgados artesanais</small>
        </Link>
        <nav className="nav-links">
          <Button variant="link" onClick={scrollMenu}>
            Nosso cardápio
          </Button>
          <a href={business.instagram_url} target="_blank" rel="noreferrer">
            Instagram
            <ArrowUpRight className="inline size-3 ml-1" />
          </a>
          <Button className="cart-trigger" onClick={() => setOpen(true)}>
            <ShoppingBag />
            Meu pedido<span className="cart-count">{count}</span>
          </Button>
        </nav>
      </header>
      <main>
        <section className="hero">
          <img
            className="hero-photo"
            src={hero.url}
            alt="Torta artesanal dourada com uma fatia servida"
          />
          <div className="container-wide hero-inner">
            <div className="eyebrow">Artesanal de verdade · {business.pickup_city}, {business.pickup_state}</div>
            <h1>NELGRANO</h1>
            <p className="hero-subtitle">Tortas e salgados artesanais</p>
            <p className="hero-description">
              Receitas artesanais feitas para reunir quem você ama. Produtos preparados com
              ingredientes selecionados e muito carinho, para sua revenda ou festa.
            </p>
            <div className="hero-actions">
              <Button variant="secondary" className="h-11 px-6" onClick={scrollMenu}>
                Conheça nosso cardápio
                <ArrowRight />
              </Button>
              <Button
                variant="outline"
                className="h-11 bg-transparent text-primary-foreground border-primary-foreground/40"
                asChild
              >
                <a href={`https://wa.me/${business.whatsapp_number}`} target="_blank" rel="noreferrer">
                  <MessageCircle />
                  Fale com a gente
                </a>
              </Button>
            </div>
          </div>
          <span className="hero-illustration">Imagem ilustrativa</span>
        </section>
        <div className="container-wide trust-band">
          <div className="trust-item">
            <Clock3 />
            <div>
              <strong>Feito sob encomenda</strong>
              <span>Com pelo menos 24h de antecedência</span>
            </div>
          </div>
          <div className="trust-item">
            <Truck />
            <div>
              <strong>Entrega ou retirada</strong>
              <span>Em {business.pickup_city} e região, a combinar</span>
            </div>
          </div>
          <div className="trust-item">
            <Snowflake />
            <div>
              <strong>Do seu jeito</strong>
              <span>Congelados ou prontos para uso</span>
            </div>
          </div>
          <div className="trust-item">
            <HeartHandshake />
            <div>
              <strong>Para revender ou celebrar</strong>
              <span>Preços de atacado, sem mínimo</span>
            </div>
          </div>
        </div>
        <div className="container-wide">
          {data.holiday?.active && (
            <section className="holiday">
              <div className="holiday-copy">
                <Sparkles />
                <div>
                  <div className="eyebrow">Natal & Réveillon · Reservas abertas</div>
                  <h2>{data.holiday.title}</h2>
                  <p>{data.holiday.message}</p>
                </div>
              </div>
              <Button variant="outline" onClick={scrollMenu}>
                Montar encomenda
                <ArrowRight />
              </Button>
            </section>
          )}
          <section id="cardapio" className={!data.holiday?.active ? "pt-10" : ""}>
            <header className="catalog-heading">
              <div className="eyebrow">Da nossa cozinha para a sua mesa</div>
              <h2>Nosso cardápio</h2>
              <p>Escolha seus favoritos. O carinho já vem em cada receita.</p>
            </header>
            <div className="catalog-toolbar">
              <div className="category-tabs" role="tablist" aria-label="Categorias">
                {categories.map((c) => (
                  <Button
                    key={c}
                    role="tab"
                    aria-selected={category === c && !search}
                    variant={category === c && !search ? "default" : "ghost"}
                    onClick={() => {
                      setCategory(c);
                      setSearch("");
                    }}
                  >
                    {c === "Empadas, pastéis e outros" ? "Empadas, pastéis & outros" : c}
                  </Button>
                ))}
              </div>
              <label className="search-wrap">
                <Search />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Encontre seu favorito…"
                  aria-label="Buscar produtos"
                />
              </label>
            </div>
            <div className="category-title">
              <h3>{search ? "Seus favoritos" : category}</h3>
              <span>
                {!search && category === "Tortas salgadas"
                  ? "Média · aprox. 1,2 kg | Grande · aprox. 2,4 kg"
                  : `${products.length} opções · preços por unidade`}
              </span>
            </div>
            <div className="product-grid">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} onAdd={add} />
              ))}
            </div>
            {!products.length && (
              <p className="py-8 text-center text-muted-foreground">Nenhum produto encontrado.</p>
            )}
            <p className="catalog-note">
              Sabor artesanal, preço de atacado. Escolha os produtos e combine os detalhes com a
              nossa equipe.
            </p>
          </section>
        </div>
        <section className="contact-band">
          <div className="container-wide contact-grid">
            <div>
              <div className="wordmark text-primary mb-4">NELGRANO</div>
              <p>
                Feitos com carinho.
                <br />
                Para os seus melhores encontros.
              </p>
            </div>
            <div>
              <h3>Venha nos encontrar</h3>
              <p>
                {pickupAddress(business)}
                <br />
                {hoursText(business)}
              </p>
            </div>
            <div>
              <h3>Vamos conversar?</h3>
              <a href={`https://wa.me/${business.whatsapp_number}`} target="_blank" rel="noreferrer">
                <MessageCircle className="inline size-4 mr-2" />
                +{business.whatsapp_number}
              </a>
              <br />
              <a
                href={business.instagram_url}
                target="_blank"
                rel="noreferrer"
              >
                <Instagram className="inline size-4 mr-2" />
                {business.instagram_handle}
              </a>
              <p className="mt-2">Pix ou dinheiro · Entrega a combinar</p>
            </div>
          </div>
        </section>
      </main>
      <footer className="container-wide footer">
        <span>© {new Date().getFullYear()} Nelgrano. Feito para compartilhar.</span>
        <Link to="/auth">
          Área da equipe
          <ArrowUpRight className="inline size-3 ml-1" />
        </Link>
      </footer>
      {count > 0 && !open && (
        <div className="fixed bottom-5 right-5 z-20">
          <Button className="h-12 shadow-lg" onClick={() => setOpen(true)}>
            <ShoppingBag />
            Ver pedido · {count} {count === 1 ? "item" : "itens"}
          </Button>
        </div>
      )}
      {open && <OrderDrawer business={business} items={items} setItems={setItems} onClose={() => setOpen(false)} />}
    </>
  );
}
