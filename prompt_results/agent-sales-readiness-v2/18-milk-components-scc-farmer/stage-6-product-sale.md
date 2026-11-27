# Stage 6 — Product sale

Check: Call `sellLivestockProduct`; confirm the engine-derived milk quote is used and caller prices rejected.

## What works

The public dispatcher tool is `sell_product` (`src/farmbench/tools/registry/markets.ts:654-659`); it normalizes aliases and calls `sellLivestockProduct` (`:771-777`), defined at `src/farmbench/tools/livestock/registry-livestock-sales.ts:356` and re-exported via `registry-livestock.ts:2511`. Catalog base price drives `baseRevenueCents` (`:975-982`); caller-supplied quality/tank/grade fields are collected as `ignoredArgs` (`:363-380`). [[lat.md/tool-plumbing#Livestock sales and processing]]

## What is broken or missing for an AI agent

A doc naming `registry-livestock-sales.ts#sellLivestockProduct` as a public tool is citing an internal entry point; the agent invokes `sell_product`. `priceCents` is not an accepted quality override, but the tool returns `priceCentsPerUnit: product.base_price.amount_cents` (`:1218`), which is not the effective component-adjusted unit price.

## How to fix

Cite `sell_product` in agent-facing docs and add `effectiveUnitPriceCents = revenueCents / quantity` to the sale result.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
