# Stage 5 — Seed path

The agent needs to know whether seed can be monetised, and `seedOrderDepositCents` must be recognised as a cost-side mechanic. **Seed is buy-only: the deposit helper is a non-refundable purchase cost and no tool in the registry sells seed.**

## What works

- `seedOrderDepositCents` (`src/farmbench/engine/input-market.ts:279-289`) is correctly scoped: it returns 10% of order cost (`SEED_ORDER_DEPOSIT_PCT = 0.1`, `:279`) only for `category === 'seed'`, and zero otherwise; it is used only in the order result payload (`:870`). [[lat.md/machinery-labor#Machinery, labor, and stores#Inputs and upkeep]]
- The helper has a live production caller (`:870`), so it is not a dead published helper; it represents a sunk cost inside a prepaid purchase rather than revenue.
- `relicense_seed` exists as a remediation-added tool for seed licensing, but it changes license state, not cash from a sale.

## What is broken or missing for an AI agent

- **F-02 — no seed sale tool exists.** A repo-wide scan finds no `sell_seed`/seed revenue tool; `sell_forage` restricts product to hay/silage (`markets.ts:439-445`), `sellLivestockProduct` requires `product.category === 'livestock'` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:231-232`), and crop-sale redirects exclude seed. A `sell_forage(product:'seed-corn')` or `sell_product(product:'seed')` call can only end in `VALIDATION_ERROR`/`UNKNOWN_ID`.
- **F-02 — the opportunity surface misleads.** `sell_forage_byproduct` is labelled "Sell forage, seed or a marketable byproduct" with tool `sell_forage` (`src/farmbench/engine/profit-opportunities.ts:333-336`) and is applicable when a lot has `seedLotId` or a `SEED-` product id (`:490-494`), actively steering the agent to a tool that will reject it. [[lat.md/catalog-domains]]
- **F-02 — no explicit contract boundary.** The agent gets a generic validation rejection rather than `NOT_SELLABLE` with a redirect to the buy-only input path, so it may waste rounds probing nonexistent sale tools.
- Seed capital is therefore permanently sunk for this persona; a "forage-and-seed farm turning a profit" can only monetise hay.

## How to fix

1. Decide the product contract: either add a `sell_seed` tool with an engine-derived quote and caller-price rejection, or document seed as buy-only in `[[lat.md/tool-catalog]]` and return `NOT_SELLABLE` with a redirect from every sale tool.
2. Rename/narrow the `sell_forage_byproduct` opportunity and its applicability predicate so seed lots do not advertise a non-existent sale.
3. Add a seeded negative test asserting that a seed id cannot produce cash through any sale tool.

## Evidence

Source-verified: `input-market.ts:279-289,870`; `markets.ts:439-445`; `registry-livestock-sales.ts:231-232`; `profit-opportunities.ts:333-336,483-495`; tool registry scan for `sell_seed`. [[lat.md/catalog-domains#Catalog domains]] No fixed-seed probe result is available (F-07).
