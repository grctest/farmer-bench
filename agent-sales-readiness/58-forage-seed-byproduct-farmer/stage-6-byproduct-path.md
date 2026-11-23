# Stage 6 — Byproduct path

The agent checks whether livestock byproducts (whey, brewers' grain, straw) have a live sale. They do not: the byproduct pricing helper is **dead code with no callers**, and `sellLivestockProduct` accepts only catalog products of category `livestock`, so byproduct ids cannot be sold. The byproduct revenue path is a no-op.

## What works

- `sellLivestockProduct` itself is live and well-guarded when given a real livestock product: it rejects caller-supplied prices via `PRODUCT_PRICE_ARGS` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:104-113,159-171`), checks catalog category `livestock` (`:172-177`), validates quantity (`:281-291`), applies residue/welfare/milk gates (`:292-471`), and can debit buyer standing on a failed residue test (`:347-373`). It is reachable through `sell_product` (`markets.ts:1117-1124`) and `market-channels.ts:378`. [[lat.md/marketing-channels]] [[lat.md/tool-catalog#Markets and logistics]]
- The byproducts are at least *modelled* on the input/feed side: `BYPRODUCT_FEEDS` and `BYPRODUCT_FEED_VALUE` (`livestock-ration.ts:648-658`) define whey/brewers'-grain/straw energy values.

## What is broken or missing for an AI agent

- **F-04 — byproduct sale is dead code.** `priceByproductAgainstRation` (`livestock-ration.ts:665-705`), `BYPRODUCT_FEED_VALUE` (`:654-658`) and `BYPRODUCT_FEEDS` (`:648`) have **no callers** anywhere in `src/` or `tests/` — a grep across the whole repo returns only the definition file. A published pricing helper with zero live callers is a defect, not a pass. [[lat.md/tool-domains]]
- `sellLivestockProduct` requires `product.category === 'livestock'` (`registry-livestock-sales.ts:172-177`); byproducts live in `feed.json` (category `feed`) or are not catalog products at all, so they return `UNKNOWN_ID`. Probe (seed 1): `sell_product(whey)` → `UNKNOWN_ID {'productId':'whey'}`.
- No byproduct inventory lot is ever minted by any production system, and no byproduct sale tool is registered, so there is no byproduct `valueCents` → cash path even conceptually.

## How to fix

- Give `priceByproductAgainstRation` a live caller: add a `byproduct` branch to a sale tool (or a `sell_byproduct` tool) that mints/debits byproduct lots and prices them through this helper, with caller-price rejection mirroring `sellLivestockProduct`.
- Add byproduct products to the catalog with a sellable category, or extend `sellLivestockProduct`'s accepted categories to include a `byproduct` category with dedicated gates.
- Add a seeded test asserting a byproduct sale posts cash and a ledger credit, so the helper is no longer publishable-but-unused. [[lat.md/validity-evidence#Baselines]]

## Evidence

Source-verified: `livestock-ration.ts:648-705` (definitions, zero external callers); `registry-livestock-sales.ts:104-113,159-177,281-291,347-373`; `markets.ts:1117-1124`; `market-channels.ts:378`; `feed.json` (category `feed`). Probe (seed 1): `E sell_product(byproduct whey): false UNKNOWN_ID {"productId":"whey"}`. [[lat.md/crops#Forage enterprise]]
