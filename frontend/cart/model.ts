import type { Product } from "../api";
export type Bag = Record<number, number>;
export const maxQuantity = (product: Product) => Math.min(99, product.stock);

export function summarize(products: Product[], bag: Bag) {
  const lines = products.filter((p) => bag[p.id]);
  return {
    lines,
    count: lines.reduce((sum, p) => sum + bag[p.id], 0),
    total: lines.reduce((sum, p) => sum + bag[p.id] * p.price, 0),
    canCheckout:
      lines.length > 0 && lines.every((p) => bag[p.id] <= maxQuantity(p)),
    items: lines.map((p) => ({ productId: p.id, quantity: bag[p.id] })),
  };
}
