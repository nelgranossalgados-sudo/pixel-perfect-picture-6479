import tortas from "@/assets/tortas.asset.json";
import quiches from "@/assets/quiches.asset.json";
import semifolhados from "@/assets/semifolhados.asset.json";
import empadas from "@/assets/empadas.asset.json";
export const categoryImages: Record<string, string> = {
  "Tortas salgadas": tortas.url,
  Quiches: quiches.url,
  Semifolhados: semifolhados.url,
  "Empadas, pastéis e outros": empadas.url,
};

const productImages: Record<string, Record<string, string>> = {
  "Tortas salgadas": {
    "Carne de Sol na Nata": "torta-carne-sol", "Queijo do Reino": "torta-queijo-reino",
    "Lombo com Barbecue": "torta-lombo", "Camarão": "torta-camarao", "Bacalhau": "torta-bacalhau",
    "Frango com Milho": "torta-frango-milho", "Frango Creme de Cebola": "torta-frango-cebola", "Charque Cremoso": "torta-charque",
  },
  "Quiches": {
    "Carne de Sol na Nata": "quiche-carne-sol", "Lombo com Barbecue": "quiche-lombo", "Charque Cremoso": "quiche-charque",
    "Bacalhau": "quiche-bacalhau", "Camarão Creme de Queijo": "quiche-camarao-queijo", "Camarão": "quiche-camarao",
    "Frango com Creme de Cebola": "quiche-frango-cebola", "Queijo do Reino": "quiche-queijo", "Alho-poró": "quiche-alho-poro",
  },
  "Semifolhados": {
    "Croissant de Frango": "croissant-frango", "Croissant de Frango com Bacon": "croissant-frango-bacon",
    "Croissant de Frango e Calabresa": "croissant-frango-calabresa", "Croissant de Calabresa e Queijo": "croissant-calabresa-queijo",
    "Croissant de Queijo": "croissant-queijo", "Croissant de Queijo e Presunto": "croissant-presunto-queijo",
    "Croissant sem Recheio": "croissant-sem-recheio", "Hambúrguer": "hamburguer", "Fraldinha de Charque": "fraldinha-charque",
    "Fraldinha de Queijo": "fraldinha-queijo", "Fraldinha de Frango": "fraldinha-frango",
  },
  "Empadas, pastéis e outros": {
    "Coxinha 150 g": "coxinha", "Empada de Frango": "empada-frango", "Empada de Palmito": "empada-palmito",
    "Empada de Queijo do Reino": "empada-queijo", "Empada de Lombo com Barbecue": "empada-lombo", "Empada de Camarão": "empada-camarao",
    "Pastel de Forno de Queijo": "pastel-queijo", "Pastel de Forno de Frango": "pastel-frango",
    "Bauru Semifolhado de Verdura": "bauru-verdura", "Bauru de Frango": "bauru-frango", "Bauru Pizza": "bauru-pizza",
  },
};

export function productImage(category: string, name: string): string | undefined {
  const filename = productImages[category]?.[name];
  return filename ? `/produtos/${filename}.png` : categoryImages[category];
}
