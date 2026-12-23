import { Router } from "express";
import { db } from "../db";

export const productsRouter = Router();

productsRouter.get("/", async (_, res) => {
  res.json(await db.product.findMany({ orderBy: { id: "asc" } }));
});
