# Stage 6 — Product sale

The agent invokes `sell_product` (or a market-channel variant) with `product: 'milk'`. The public route is registered and the engine quote is authoritative; caller-supplied prices are rejected.

## What works

- `sellLivestockProduct` (`registry-livestock-sales.ts:190`) is reached from `sell_product` in `tools/registry/markets.ts:615` (with alias normalization at `:613`) and from `market-channels.ts:428`; product must exist in the catalog with `category === 'livestock'` (`:228-233`). `milk` is published in `catalog/data/products/livestock.json`. [[lat.md/tool-catalog#Markets and logistics]]
- `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:133-142`) covers `priceCentsPerUnit`, `pricePerKg`, `unitPriceCents`, etc.; any such caller arg returns `INVALID_SALE` at `:215-227`. Quality/standing caller args are ignored at `:199-213`.
- The payable amount uses the catalog base price multiplied by certification/welfare/honey/shell factors (`:701-709`), then the component/SCC net multiplier (`:715-719`), cold-chain losses (`:722-753`), and posts a balanced ledger entry (`:827-877`). [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- There is no *engine quote tool* for milk analogous to crop `netQuoteCentsPerUnit`; the sale price is only visible in the post-sale result data, so the agent cannot compare channels before committing.
- `schedulePickup: true` posts to `receivables` instead of `cash` (`:831-835`) and schedules a processor pickup 14 days out by default (`:806-815`); an agent optimising daily cash must know this distinction, which is not in the tool description.
- Buyer standing (`processor` reputation) is written after sale (`:877`) but never read by the milk quote; only crop quotes consume `reputationPriceMultiplier` via `settledLotPriceCents`.

## How to fix

Add a `get_milk_quote` read tool using the same component/SCC/cold-chain math, and document the cash-vs-receivables trade-off in the tool description; consider feeding `processor` reputation into the milk price.

## Evidence

- `src/farmbench/tools/registry/markets.ts:613-615`, `market-channels.ts:428`, `registry-livestock-sales.ts:133-142,199-227,701-877`.
- Probe unavailable (F-08). [[lat.md/community-welfare#Counterparty reputation]]
