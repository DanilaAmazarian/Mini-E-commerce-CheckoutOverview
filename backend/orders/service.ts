import { db } from "../db";
import type { Checkout } from "./schema";

export class StockError extends Error {}

export function createOrder({ items }: Checkout) {
  // Acquire row locks in a consistent order across competing checkouts.
  const lines = [...items].sort((a, b) => a.productId - b.productId);
  return db.$transaction(async (tx) => {
    const orderItems = [];
    let total = 0;
    for (const { productId, quantity } of lines) {
      const [product] = await tx.product.updateManyAndReturn({
        where: { id: productId, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
        select: { price: true },
      });
      if (!product)
        throw new StockError(
          "Stock changed. Check the quantities in your bag.",
        );
      orderItems.push({ productId, quantity, unitPrice: product.price });
      total += quantity * product.price;
    }
    return tx.order.create({
      data: { total, items: { create: orderItems } },
      include: { items: true },
    });
  });
}

export function findOrder(id: string) {
  return db.order.findUnique({
    where: { id },
    include: { items: true },
  });
}
