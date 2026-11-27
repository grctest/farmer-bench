# Stage 3 — Standing and gate

Check: Check `buyerStanding` and `buyerChannelGate`; does low standing actually block or shrink a channel?

## What works

`buyerStanding` (`src/farmbench/engine/apiary-quality.ts:457-509`) is live at `registry-apiary-harvest.ts:271`, `registry-livestock-bees-actions.ts:606,1558-1560` and `tools/registry/foundation.ts:579`. `buyerChannelGate` (`:867-897`) is live at `registry-livestock-sales.ts:877`, returning `BUYER_SUSPENDED` with zero saleable pounds for a suspended band (`:883-894`). [[lat.md/enterprise-economics#Apiary quality]]

## What is broken or missing for an AI agent

The gate is a **rejection**, not a partial sale: `honeyGate.saleableLb < quantity` returns the original state with no cash posted (`registry-livestock-sales.ts:895-907`).

## How to fix

Offer a partial-fill path that sells `saleableLb` and reports the remainder, or expose a dedicated `"sell up to cap"` argument.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
