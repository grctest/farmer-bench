# Stage 7 — Public sale

The agent invokes `sell_product` with `product: 'honey_extracted'`. The tool reaches the live honey sale handler, uses the engine/catalog quote, and rejects caller-supplied prices.

## What works

- `sell_product` (`tools/registry/markets.ts:615`) normalizes aliases and calls `sellLivestockProduct` (`registry-livestock-sales.ts:190`); `honey_extracted` is a livestock catalog product. [[lat.md/tool-catalog#Markets and logistics]]
- Caller prices are rejected via `PRODUCT_PRICE_ARGS` (`:133-142,215-227`); caller grade/standing/moisture/purity args are ignored (`:199-213`). The sale uses catalog base price × certification × welfare × buyer premium × quality multiplier (`:701-708`).
- `buyerChannelGate` is applied before pricing (`:634-668`), so a suspended seller or oversized lot cannot settle. [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- `manage_bees action=extraction` (`registry-livestock-bees-actions.ts:1207-1275`) draws down `colony.honeyKg` and books labour but mints no inventory lot; if the agent extracts instead of using `action=harvest` (`registry-livestock-bees.ts:87` → `registry-apiary-harvest.ts:28`), the honey is orphaned and `sell_product` sees zero inventory. Without `quantityKg` the action is explicitly "advisory only" (`:1226-1233`).
- The fallback schema for `manage_bees` includes `channelCapLb`, `storageBookedLb` and `unsoldLb` (`input-schema-fallbacks.json`), but the sale handler does not read a caller-supplied cap; an agent may believe it can negotiate capacity.
- No pre-sale quote tool combines grade, standing and oversupply discount, so the agent cannot compare buyer terms before committing the lot.

## How to fix

Make `action=extraction` mint the same graded lot as `action=harvest` (or clearly reject when no harvest follows), and add a `get_honey_quote` read tool using the sale's exact formula.

## Evidence

- `src/farmbench/tools/registry/markets.ts:613-615`; `tools/livestock/registry-livestock-sales.ts:190-227,600-708`; `tools/livestock/registry-livestock-bees-actions.ts:1207-1275`; `tools/livestock/registry-livestock-bees.ts:87`; `tools/livestock/registry-apiary-harvest.ts:28`.
- Probe unavailable (F-08). [[lat.md/tool-domains#Bee and apiary actions]]
