import { Router } from "express";
import { checkout } from "./schema";
import { createOrder, findOrder } from "./service";

export const ordersRouter = Router();

ordersRouter.post("/", async (req, res) => {
  const parsed = checkout.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid cart" });

  const order = await createOrder(parsed.data);
  res.status(201).json(order);
});

ordersRouter.get("/:id", async (req, res) => {
  const order = await findOrder(req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  res.json(order);
});
