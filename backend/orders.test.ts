import { afterAll, beforeAll, expect, it } from "vitest";
import request from "supertest";
import { app } from "./app";
import { db } from "./db";

let a: number, b: number;
const create = (stock: number) =>
  db.product.create({
    data: {
      title: "Fixture",
      artist: "Test",
      genre: "Test",
      price: 1250,
      stock,
    },
  });
beforeAll(async () => {
  a = (await create(5)).id;
  b = (await create(1)).id;
});
afterAll(async () => {
  const ids = [a, b].filter(Number.isInteger);
  const where = { productId: { in: ids } };
  const lines = await db.orderItem.findMany({ where });
  await db.$transaction([
    db.orderItem.deleteMany({ where }),
    db.order.deleteMany({ where: { id: { in: lines.map((l) => l.orderId) } } }),
    db.product.deleteMany({ where: { id: { in: ids } } }),
  ]);
  await db.$disconnect();
});
const post = (...items: unknown[]) =>
  request(app).post("/api/orders").send({ items });
const line = (productId: number, quantity = 1) => ({ productId, quantity });
const stock = async (id: number) =>
  (await db.product.findUniqueOrThrow({ where: { id } })).stock;

it("lists products in ascending ID order", async () => {
  const { body } = await request(app).get("/api/products").expect(200);
  const ids = body.map((product: { id: number }) => product.id);
  expect(ids).toContain(a);
  expect(ids).toContain(b);
  expect(ids.indexOf(a)).toBeLessThan(ids.indexOf(b));
});

it("returns 404 for an unknown order", async () => {
  await request(app)
    .get("/api/orders/missing")
    .expect(404, { error: "Order not found" });
});

it("rejects malformed JSON before checkout", async () => {
  await request(app)
    .post("/api/orders")
    .type("json")
    .send("{")
    .expect(400, { error: "Invalid request" });
});

it("persists server prices and decrements stock", async () => {
  const before = await stock(a);
  const { body } = await post(line(a, 2)).expect(201);
  const saved = await request(app)
    .get("/api/orders/" + body.id)
    .expect(200);
  expect(saved.body).toMatchObject({
    total: 2500,
    status: "PLACED",
    items: [{ ...line(a, 2), unitPrice: 1250 }],
  });
  expect(await stock(a)).toBe(before - 2);
});
it.each([0, -1, 1.5, 100])("rejects quantity %s", async (q) => {
  await post(line(a, q)).expect(400);
});
it("rejects empty carts, duplicate products and price overrides", async () => {
  await post().expect(400);
  await post(line(a), line(a)).expect(400);
  await post({ ...line(a), price: 1 }).expect(400);
});
it("rolls back earlier deductions", async () => {
  const before = await stock(a);
  await post(line(a), line(b, 2)).expect(409);
  expect(await stock(a)).toBe(before);
});
it("sells the last copy once", async () => {
  const results = await Promise.all([post(line(b)), post(line(b))]);
  expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  expect(await stock(b)).toBe(0);
});
