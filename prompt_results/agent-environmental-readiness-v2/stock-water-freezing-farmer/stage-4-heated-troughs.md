# Stage 4 — Heated troughs

**Question:** do `checkStockWater` / `installTroughHeater` mutate water state, and is the heater opportunity reachable?

## Source-verified mechanics

- `installTroughHeater(state, herdId, clock)` (`src/farmbench/engine/water-operations.ts:397-429`) charges `TROUGH_HEATER_COST_CENTS = 3_500` (`:42`), guards duplicates and a 16-herd cap, and appends `herdId` to `waterOps.heatedTroughs`.
- The public tool `manage_water_ops action=heater` (`src/farmbench/tools/registry/water-operations.ts:98-126`) additionally writes `herd.waterQuality = { ..., qualityScore: 1, heated: true, frozenFraction: 0 }` and returns `{ heated: true, frozenFraction: 0 }`.
- `checkStockWater` (`:432-500`) records a `StockWaterRecord` per check, charges `STOCK_WATER_ICE_BREAKING_CENTS = 600` (`:44`) when `frozen >= 0.25`, and emits a `STOCK_WATER_FROZEN` notice.
- `waterOpsFor(state).heatedTroughs` is passed into the tick via `src/farmbench/engine/livestock.ts:509-510`, and `thermalReserveForHerd` receives `herd.waterQuality?.heated === true || heatedTroughs.includes(herd.id)` (`livestock-tick.ts:886`), so both seams reach settlement.

## Gaps / broken

- Two seams must agree: `waterOps.heatedTroughs` (engine function) and `herd.waterQuality.heated` (tool). Calling the engine helper directly without the tool wrapper leaves `waterQuality` unset; reads that use `waterQuality.heated` (`foundation.ts:439`, `observe-views.ts:2144-2146`) will show `heaterEffective: false` while the tick uses the ops seam and shows no freeze. Canonical dispatch goes through the tool, so this is a latent API trap rather than a playthrough blocker.
- The heater cost is a flat 3,500 cents with no ongoing energy charge, so a "heated" trough stays effective all season after one payment.

**Verdict:** works through the public tool; dual-seam divergence for direct engine callers. **Runtime-probed: none.**
