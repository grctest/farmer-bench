# Stage 1 — Orientation

Question: do observation and processing reads expose line yields, finished lots, grades and shelf
life?

## What works

- **source-verified** The observation processing slice publishes the line catalog (kind, label, capacity, grade) and max lines through `PROCESSING_LINES` (`src/farmbench/engine/observe-alerts.ts:2300-2420`).
- **source-verified** Finished-good batches are persisted on `extendedSystems.valueAdded.batches` with `outputLotId`, `sourceLotId`, `producedYearIndex`, `producedDay`, `shelfLifeDays` and `spoiled`.
- **source-verified** Inventory lots expose product id, quantity, grade and storage quality, and the sale gate returns a typed block (`FinishedGoodSaleBlockWithSpoilage`, `value-added-processing.ts:620-650`).

## What is missing for an agent

- **source-verified** The observation does not show each finished lot's expiry day or remaining shelf life; the agent must reconstruct it from batch fields.
- **source-verified** The finished-good register price is not listed beside the lot; `sell_product` returns it only after the sale.

Fix: publish per finished lot `expiresDay`, `remainingDays`, `spoiled` and `registerPriceCentsPerKg`.
