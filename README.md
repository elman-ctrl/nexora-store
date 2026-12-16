# Nexora Store

A demo shop for network hardware, audio and desk accessories. Six original SVG illustrations, a responsive catalog and a PostgreSQL inventory back a simulated checkout.

![Nexora desktop storefront](template/previews/store-1440.png)

[Mobile screenshot](template/previews/store-390.png) · [Checkout transaction](frontend/app/api/store/route.ts) · [Integration tests](frontend/tests.mjs)

## Start locally

Use Node 24, pnpm 10.28.2 and Docker Compose v2. Keep ports 5456 and 8181 free.

```sh
pnpm install --frozen-lockfile
pnpm run configure
docker compose up -d --wait
pnpm run setup
pnpm run build
pnpm start -p 8181 -H 127.0.0.1
```

Open [the storefront](http://127.0.0.1:8181). The configuration script generates a private .env once. Keep this file for the lifetime of the database volume. On subsequent runs start Compose and the app again. Stop PostgreSQL with `docker compose down`.

## Try a purchase

1. Filter by Networking, save Core AX and open Favorites.
2. Select the router, add it to the bag and refresh. The bag, favorites and theme persist in local storage.
3. Place a demo order. No payment or delivery occurs.
4. Open Admin in the footer and use the locally generated ADMIN_KEY from .env. Check recent orders and update the stock count. Leaving the dashboard clears its key from component state.

## How checkout works

Next.js App Router serves the React and Tailwind interface. The store endpoint accepts product IDs and positive integer quantities. The server loads prices in whole USD and decrements available stock conditionally inside a Prisma transaction. Stable ID ordering reduces lock conflicts. A missing or unavailable item rolls back the whole purchase and returns 409. Each order stores a snapshot of item names, quantities and prices.

Run `pnpm test` in a second terminal against the running local demo. The suite checks malformed quantities, anonymous staff requests, rollback and two shoppers competing for one unit. It uses a temporary product and cleans up its test order. CI repeats this with a fresh database.

## Scope

Fictional products and specifications. Use locally with test data only. Shared-key administration is for demonstrations. Production use would require authenticated staff accounts, rate limits, idempotent checkout and payment integration. No real customer information is collected.
