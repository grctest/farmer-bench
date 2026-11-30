# Stage 4 — Drying

Question: does the agent burn fuel to hit target moisture?

## Design intent

`lat.md/crops.md` and `lat.md/machinery-labor.md` define dryer fuel, throughput and cost posting.

## What works (source-verified)

- `drying.ts#estimateDrying` (`:132`) and `#dryerBatchFuelGallons` (`:538`) quantify fuel; `storage.ts#dryBatch` (`:611-825`) gates on capacity/fuel, posts a metered fuel ledger line (`:788-793`) and mutates moisture. `dryerIsServiced` (`:291`) blocks an out-of-service dryer.

## What is broken / missing for an AI agent

- **Low finding:** when `persistedDryer === undefined`, `storage.ts:760-761` sets `fuelCostCents = 0` and there is no effective drying air temperature (`drying.ts:659`). A farm with no dryer state dries for free — an unearned edge.

## How to fix

Return `NO_DRYER` with an enabling tool, or supply an engine-owned default dryer profile in `dryBatch`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Fuel accounting exists via dryerBatchFuelGallons (:400-452); free drying without a persisted dryer remains open (Low).
