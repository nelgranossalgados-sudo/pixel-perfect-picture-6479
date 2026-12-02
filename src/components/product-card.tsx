import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { money, type Product, type CartItem } from "@/lib/catalog";
import { categoryImages } from "@/lib/images";
export function ProductCard({
  product,
  onAdd,
}: {
  product: Product;
  onAdd: (item: CartItem) => void;
}) {
  const [size, setSize] = useState(product.variants[0]?.name ?? "");
  const variant = product.variants.find((v) => v.name === size) ?? product.variants[0];
  if (!variant) return null;
  return (
    <article className="product-card">
      <div className="product-photo">
        <img
          src={product.image_url ?? categoryImages[product.category]}
          alt={product.name}
          loading="lazy"
        />
        {(!product.image_url || product.illustrative) && (
          <span className="image-label">Imagem ilustrativa</span>
        )}
      </div>
      <div className="product-body">
        <h3>{product.name}</h3>
        <p>
          {product.description ||
            (product.category === "Tortas salgadas"
              ? "Uma receita para compartilhar."
              : "Feito artesanalmente, do nosso jeito.")}
        </p>
        {product.category === "Tortas salgadas" && product.variants.length > 1 && (
          <fieldset className="variant-options">
            <legend>Escolha o tamanho</legend>
            {product.variants.map((v) => (
              <label className="variant-option" key={v.name}>
                <input type="radio" name={`size-${product.id}`} value={v.name} checked={size === v.name} onChange={() => setSize(v.name)} />
                <span>{v.name}{v.name === "Média" ? " · 1,2 kg" : v.name === "Grande" ? " · 2,4 kg" : ""}</span>
                <strong>{money(v.price)}</strong>
              </label>
            ))}
          </fieldset>
        )}
        {product.category !== "Tortas salgadas" && product.variants.length > 1 && (
          <select
            className="variant-select"
            aria-label={`Tamanho de ${product.name}`}
            value={size}
            onChange={(e) => setSize(e.target.value)}
          >
            {product.variants.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name}{" "}
                {v.name === "Média"
                  ? "· aprox. 1,2 kg"
                  : v.name === "Grande"
                    ? "· aprox. 2,4 kg"
                    : ""}
              </option>
            ))}
          </select>
        )}
        {product.video_url && (
          <video src={product.video_url} controls preload="none" className="mb-3 w-full" />
        )}
        <div className="product-bottom">
          <div className="product-price">
            {money(variant.price)}
            <small>
              {variant.name === "Unidade" ? "por unidade" : `tamanho ${variant.name.toLowerCase()}`}
            </small>
          </div>
          <Button
            className="add-button"
            onClick={() =>
              onAdd({
                product_id: product.id,
                name: product.name,
                size: variant.name,
                price: variant.price,
                quantity: 1,
              })
            }
          >
            <Plus />
            Adicionar
          </Button>
        </div>
      </div>
    </article>
  );
}
