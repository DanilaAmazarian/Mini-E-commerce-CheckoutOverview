import type { ErrorRequestHandler } from "express";
import { StockError } from "./orders/service";

export const handleError: ErrorRequestHandler = (err, _, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof StockError)
    return res.status(409).json({ error: err.message });
  if (err.status === 400 || err.status === 413)
    return res.status(err.status).json({ error: "Invalid request" });
  console.error(err);
  res.status(500).json({ error: "Could not process request" });
};
