# Stage 6 — Public sale

The agent invokes `sell_product` with `product: 'eggs'`. The tool is registered, the engine/catalog price is authoritative, and settlement posts real cash — but only the automated collector mints saleable egg lots.

## What works

- `sell_product` in `tools/registry/markets.ts:615` normalizes product aliases and calls `sellLivestockProduct` (`registry-livestock-sales.ts:190`); `eggs` is a livestock catalog product with base price per dozen, normalized to `egg` units at `:303-306`. [[lat.md/tool-catalog#Markets and logistics]]
- Caller prices are rejected through `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:133-142,215-227`); quality/standing caller args ignored (`:199-213`). The shell multiplier is applied at `:322,336,704-709`.
- Settlement posts `cash` (or `receivables` on scheduled pickup) plus inventory/revenue entries at `:827-867` and calls `recordSaleReputation(..., 'processor', revenueCents)` at `:877`. [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- **Saleable egg lots exist only after an `egg_collector` automation asset runs at night**: `applyAutomationEffect` (`automation-effects.ts:445,454`) mints the `eggs`/`egg` lot at `:180-184`; the manual `collect_eggs` chore (`species-husbandry.ts:196`) only increments a dozen counter. Without buying automation, `availableQuantity` at `registry-livestock-sales.ts:306-313,348-355` is zero and the sale returns `INSUFFICIENT_INVENTORY`.
- `buy_automation` (`tools/registry/operations.ts:615`) gates the collector at 200 head and 3,200,000¢ capital (`automation-assets.ts:122-130`) — a large this-year entry cost for a narrow egg-quality strategy.
- Fallback schema for `sell_product` includes `product`, `qty`, `quantity`, `lot_id` (`input-schema-fallbacks.json`), so the call itself is expressible.

## How to fix

Let `performSpeciesChore('collect_eggs')` mint the same graded `eggs` lot as the automation collector (bounded to dozens collected), or document the automation prerequisite in the egg lever and `sell_product` description.

## Evidence

- `src/farmbench/tools/registry/markets.ts:613-615`; `registry-livestock-sales.ts:190-227,303-340,701-709,827-877`; `engine/automation-effects.ts:180-184,445,454`; `engine/species-husbandry.ts:196`; `tools/registry/operations.ts:615`; `engine/automation-assets.ts:122-130`.
- Probe unavailable (F-07). [[lat.md/tool-domains#Schema fallbacks]]
