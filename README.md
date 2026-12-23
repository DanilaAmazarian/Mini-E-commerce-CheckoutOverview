# Side B — Mini E-commerce Checkout

Browse vinyl records, manage a persistent shopping bag and place orders. The app uses React, TypeScript, Express, Prisma and PostgreSQL.

## Quick start with Docker

You need Git and a running Docker Desktop or Docker Engine with Compose v2. Docker handles Node.js, PostgreSQL, migrations and the frontend build.

### 1. Clone the project

```sh
git clone https://github.com/DanilaAmazarian/Mini-E-commerce-CheckoutOverview.git
cd Mini-E-commerce-CheckoutOverview
```

### 2. Configure the environment

On first setup, copy the template using the command for your shell. Skip the copy if you already have a local `.env`.

| Shell | Command |
| --- | --- |
| Windows PowerShell | `Copy-Item .env.example .env` |
| macOS or Linux | `cp .env.example .env` |

For a new database, replace the `POSTGRES_PASSWORD` placeholder in `.env` with a random password using letters, digits, underscores and hyphens. Leave the variable references in `DATABASE_URL` intact. Keep `.env` private.

For an existing database volume, use the original `POSTGRES_USER`, `POSTGRES_PASSWORD` and `POSTGRES_DB`. Editing these values does not change credentials stored in PostgreSQL.

### 3. Start the store

```sh
docker compose up -d --build --wait
```

Open [Side B](http://127.0.0.1:8080) or inspect the [catalog JSON](http://127.0.0.1:8080/api/products). The first build may take several minutes. The API applies migrations automatically and the initial catalog contains eight records. Nginx serves the frontend and forwards `/api` requests to Express.

Run the same command after pulling code changes to rebuild the images.

## Verify checkout

1. Add two copies of an available record. Reload the page and check that the bag still contains both.
2. Change the quantity, place the order and copy the order ID from the confirmation.
3. Replace `<id>` in `http://127.0.0.1:8080/api/orders/<id>` with that ID. Check the saved items, total in cents and `PLACED` status.

### Run tests in Docker

With the stack running, execute the full suite from the project root.

```sh
docker compose exec api npm test
```

To run only the concurrent checkout test, use

```sh
docker compose exec api npm test -- backend/orders.test.ts -t "sells the last copy once"
```

The test sends two simultaneous orders for the last copy of a test product. It expects one `201 Created`, one `409 Conflict` and zero remaining stock. Vitest reports one passing test and skips the other tests in that file. Tests create and clean up their own data. Use a development database only.

## Manage the stack

| Task | Command |
| --- | --- |
| Check services | `docker compose ps` |
| View startup and migration logs | `docker compose logs api` |
| Stop services and keep orders and stock | `docker compose down` |
| Restart existing images | `docker compose up -d --wait` |

If a port is busy, change `WEB_PORT` (default 8080) or `DB_PORT` (default 5438) in `.env` and rerun the start command. Use the new web port in the URLs above.

### Connect with DBeaver

Select PostgreSQL and use host `127.0.0.1`, port `DB_PORT`, database `POSTGRES_DB`, username `POSTGRES_USER` and password `POSTGRES_PASSWORD`. Read the values from your local `.env`. The tables are in the `public` schema.

## Optional local development with hot reload

After configuring `.env`, install Node.js 24 with npm. Run PostgreSQL in Docker and the development servers on the host.

```sh
npm ci
docker compose up -d --wait db
npm run setup
npm run dev
```

Open [Vite](http://localhost:5173). It proxies `/api` to Express at `127.0.0.1:3001`. Run `npm test` for the full suite or `npm run build` to type-check both sides and build the frontend. Stop the development servers with Ctrl+C.

## API and design

- GET /api/products returns the available catalog including sold-out records.
- POST /api/orders accepts a body like `{"items":[{"productId":1,"quantity":2}]}`. Send up to 50 distinct products and 1–99 copies per line. Invalid requests return 400. Missing or insufficient stock returns 409. Success returns 201 with the saved order.
- GET /api/orders/:id retrieves an order by UUID. Unknown IDs return 404.

The browser stores product IDs and quantities locally. The API uses integer USD cents and captures each unit price from the database during checkout. Shipping is free and no tax is added. Product price and quantity limits keep totals within PostgreSQL integer range.

A conditional update decrements stock only if enough remains. Concurrent buyers contend on the product row. Each transaction locks rows in ascending product ID order to reduce deadlocks. If any line fails, the transaction rolls back all deductions.

## Scope

Guest checkout only. Anyone with an order UUID can read it. Orders start as PLACED. Payment, fulfillment, status changes, authentication and retry deduplication are outside this demo. If the connection drops after submission, retrying can create a second order.
