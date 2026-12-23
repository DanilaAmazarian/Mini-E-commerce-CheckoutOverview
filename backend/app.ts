import express from "express";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";

export const db = new PrismaClient();
export const app = express();
app.use(express.json());

app.get("/api/products", async (_, res) => {
  res.json(await db.product.findMany({ orderBy: { id: "asc" } }));
});

const checkout = z.strictObject({
  items: z
    .array(
      z.strictObject({
        productId: z.int().positive().max(2147483647),
        quantity: z.int().min(1).max(99),
      }),
    )
    .min(1)
    .max(50)
    .refine(
      (items) => new Set(items.map((i) => i.productId)).size === items.length,
    ),
});

class StockError extends Error {}

app.post("/api/orders", async (req, res) => {
  const parsed = checkout.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid cart" });
  // Acquire row locks in a consistent order across competing checkouts.
  const lines = parsed.data.items.sort((a, b) => a.productId - b.productId);
  const order = await db.$transaction(async (tx) => {
    const items = [];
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
      items.push({ productId, quantity, unitPrice: product.price });
      total += quantity * product.price;
    }
    return tx.order.create({
      data: { total, items: { create: items } },
      include: { items: true },
    });
  });
  res.status(201).json(order);
});

app.get("/api/orders/:id", async (req, res) => {
  const order = await db.order.findUnique({
    where: { id: req.params.id },
    include: { items: true },
  });
  if (!order) return res.status(404).json({ error: "Order not found" });
  res.json(order);
});

const handleError: express.ErrorRequestHandler = (err, _, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof StockError)
    return res.status(409).json({ error: err.message });
  if (err.status === 400 || err.status === 413)
    return res.status(err.status).json({ error: "Invalid request" });
  console.error(err);
  res.status(500).json({ error: "Could not process request" });
};
app.use(handleError);
