# Stage 4 — Heated troughs

`checkStockWater`, `installTroughHeater`, and whether heater actions mutate water state.

## What works

- `installTroughHeated`-style action: `installTroughHeater` ([[src/farmbench/engine/water-operations.ts#installTroughHeater]]) validates the herd, refuses duplicates (`ALREADY_CONTAINED`), caps at 16, charges `TROUGH_HEATER_COST_CENTS = 3_500` through the ledger, and appends the herd id to `heatedTroughs`.
- The registry handler ([[src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries]], action `heater`) additionally sets `herd.waterQuality.heated = true` and `frozenFraction = 0`, so the heater is visible to both `waterSystemStatus.heaterEffective` and the tick's `troughHeated`.
- The tick consumes `heatedTroughs` in [[src/farmbench/engine/livestock-tick-helpers.ts#waterAvailabilityForHerd]] (called from the nightly livestock tick) so a heated trough really does stop intake loss.

## What is broken or missing

- `checkStockWater` ([[src/farmbench/engine/water-operations.ts#checkStockWater]]) reads only `heatedTroughs.includes(herdId)` for `heated`; it ignores `herd.waterQuality.heated` and `herd.stockWaterClearDay` that `waterSystemStatus` honours. The two freeze authorities can disagree for the same herd.
- When the trough is frozen (`frozen >= 0.25`), `checkStockWater` charges `STOCK_WATER_ICE_BREAKING_CENTS = 600` but writes no thaw: `frozenFraction`, `waterQuality` and `stockWaterClearDay` are unchanged. The round is a pure cost with a notice, not a state mutation.
- The frozen notice tells the agent to "use heat_trough or thaw", but no tool named `heat_trough` exists (the real paths are `manage_water_ops` action `heater` or `manage_livestock` water action `thaw`).

## How to fix

Make `checkStockWater` share `waterSystemStatus`'s `heaterEffective`, and on ice-breaking reduce the recorded frozen fraction (or set a thaw marker the tick consumes). Correct the notice's `enablingTool` to `manage_water_ops`. See findings F-H1, F-H3 and F-M3.
