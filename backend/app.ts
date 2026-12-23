import express from "express";
import { handleError } from "./errorHandler";
import { ordersRouter } from "./orders/routes";
import { productsRouter } from "./products/routes";

export const app = express();

app.use(express.json());
app.use("/api/products", productsRouter);
app.use("/api/orders", ordersRouter);
app.use(handleError);
