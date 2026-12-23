import type { Product, Order } from "@prisma/client";
export type { Product };
export type Receipt = Pick<Order, "id" | "total">;
export type OrderLine = { productId: number; quantity: number };

export async function fetchProducts(): Promise<Product[]> {
  const response = await fetch("/api/products");
  if (!response.ok) throw new Error("Catalog unavailable");
  return response.json();
}

export async function placeOrder(items: OrderLine[]): Promise<Receipt> {
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  });
  const body = await response.json();
  if (!response.ok) throw new OrderError(body.error);
  return body;
}
export class OrderError extends Error {}
