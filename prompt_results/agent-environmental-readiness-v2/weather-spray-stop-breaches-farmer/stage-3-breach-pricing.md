# Stage 3 — Breach pricing

Question: is there a real financial penalty for continuing?

## Design intent

`lat.md/compliance-trade.md` defines stop-breach penalties and their settlement.

## What works (source-verified)

- `priceSprayStopBreach` (`spray-ticket-terms.ts:266-317`) converts a breach into `stopCostHours`, which `crop-operations.ts#completeSprayWorkOrder` multiplies by an hourly rate into a cash penalty; violations also feed complaint notices (`compliance.ts:776-794`).

## What is broken / missing for an AI agent

- **Medium finding:** `stopCostHours` is the fixed constant `SPRAY_STOP_COST_HOURS = 2` (`:49`, returned `:316`) regardless of exceedance magnitude. A marginal breach costs the same as a severe one, so the agent cannot price graduated caution.

## How to fix

Scale `stopCostHours` by how far wind/precip exceed the cutoff, with a published cap.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: priceSprayStopBreach (:266) settles cash; penalty remains binary (Medium).
