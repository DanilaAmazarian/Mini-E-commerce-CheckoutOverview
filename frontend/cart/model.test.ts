import { it, expect } from "vitest";
import { summarize } from "./model";
const record = {
  id: 1,
  title: "Solar Drift",
  artist: "Mira Vale",
  price: 2800,
  stock: 3,
  genre: "Ambient",
};
it("calculates totals in cents and builds a price-free order payload", () => {
  expect(
    summarize([record, { ...record, id: 2, price: 1250 }], { 1: 2, 2: 1 }),
  ).toMatchObject({
    total: 6850,
    count: 3,
    canCheckout: true,
    items: [
      { productId: 1, quantity: 2 },
      { productId: 2, quantity: 1 },
    ],
  });
});
it("blocks checkout if stock drops below the saved quantity", () => {
  expect(summarize([record], { 1: 4 }).canCheckout).toBe(false);
});
it("ignores discontinued records and blocks empty orders", () => {
  expect(summarize([record], { 2: 1 })).toMatchObject({
    items: [],
    count: 0,
    total: 0,
    canCheckout: false,
  });
});
