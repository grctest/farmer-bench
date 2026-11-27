# Stage 7 — Milk and block

Check: Check `milkAndBlock`; are both products real saleable outputs with settled value?

## What works

`milkAndBlock` (`src/farmbench/engine/dairy-operations.ts:461-...`) is live in the nightly herd driver (`src/farmbench/engine/livestock-cohorts.ts:995-1005`) and in the milking gate (`registry-livestock.ts:1285`), so it controls whether a milking session occurs and produces a block reason, not just a notice. Milk lots then settle through `sell_product`. [[lat.md/livestock#Dairy and processing]]

## What is broken or missing for an AI agent

"Block" is an availability gate rather than a second product with a price; an agent expecting two saleable SKUs (milk and block) should read `livestock-cohorts.ts:995-1005`.

## How to fix

Rename the doc wording to "milk output plus block reasons" to avoid implying a second saleable product.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
