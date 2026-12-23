# Side B

A small vinyl store built with TypeScript, React, Vite, Express, Prisma and PostgreSQL. One npm project covers the UI and API.

## Local development

Use Node.js 24, npm and Docker with Compose v2. Start Docker Desktop first. From the repository root in PowerShell run

```powershell
Copy-Item .env.example .env
npm ci
docker compose up -d --wait
npm run setup
npm run dev
```

On macOS or Linux use `cp .env.example .env` for the first step. Setup generates the Prisma client and applies pending migrations, including eight sample records on first run.

Open [the store](http://localhost:5173). Vite proxies /api to 127.0.0.1:3001. PostgreSQL listens on 127.0.0.1:5438. Stop the development servers with Ctrl+C and the database with `docker compose down`. The named volume retains orders and stock.

## Verification

- `npm test` runs Vitest and Supertest against the configured local database after setup. Use a development database only. Tests create and clean up their own products and orders.
- `npm run build` type-checks both sides and builds the frontend into dist.
- Try adding a record twice, reloading, changing the quantity and placing an order. Copy the confirmation ID and open /api/orders/ID to verify persistence.

### Verify concurrent purchases

Complete the local setup through `npm run setup` and leave PostgreSQL running. Supertest starts the API for the test, so you can skip `npm run dev`.

From the repository root, run the last-copy test against the development database.

```sh
npm test -- backend/orders.test.ts -t "sells the last copy once"
```

The test creates a product with one copy in stock and sends two concurrent `POST /api/orders` requests for that copy. It passes when one request returns `201 Created`, the other returns `409 Conflict`, and the final stock is zero. Either request can succeed.

Vitest reports one passing test and skips the other tests in the file. The suite removes its test orders and products afterward.

## API and design

- GET /api/products returns the available catalog including sold-out records.
- POST /api/orders accepts a body like `{"items":[{"productId":1,"quantity":2}]}`. Send up to 50 distinct products and 1–99 copies per line. Invalid requests return 400. Missing or insufficient stock returns 409. Success returns 201 with the saved order.
- GET /api/orders/:id retrieves an order by UUID. Unknown IDs return 404.

The browser stores product IDs and quantities locally. The API uses integer USD cents and captures each unit price from the database during checkout. Shipping is free and no tax is added. Product price and quantity limits keep totals within PostgreSQL integer range.

A conditional update decrements stock only if enough remains. Concurrent buyers contend on the product row. Each transaction locks rows in ascending product ID order to reduce deadlocks. If any line fails, the transaction rolls back all deductions.

## Scope

Guest checkout only. Anyone with an order UUID can read it. Orders start as PLACED. Payment, fulfillment, status changes, authentication and retry deduplication are outside this demo. If the connection drops after submission, retrying can create a second order.
