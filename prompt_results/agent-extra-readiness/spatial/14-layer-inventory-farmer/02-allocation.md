# Stage 2 — Allocation

Question: does grid allocation create a typed array for every name in the layer list, not just moisture?

## What works

- **source-verified** `layers.ts#allocFieldGrid` (:161-215) allocates a `Float32Array` for every entry of `LAYER_NAMES` (via the SoA record), plus `tickWeight`, `tickWeightThermal`, the six `runningDayQ` channel accumulators, `qDay` (filled 1) and the dirty bits.
- **source-verified** `allocFieldGrid` is called by the live grid entry creation (`grid-tick.ts:709`) and by snapshot restore (`io.ts:134`).
- **source-verified** `seedSoils` draws per-cell noise on the `grid.soil` stream keyed by chunk phase and cell index, never by iteration order.

## Gaps

- Only soils (`ph`, organic matter, N/P/K, moisture) are seeded with meaningful values; the remaining layers start at zero (except qDay at 1), so "allocated" is not "initialized to truth".

## Fix

- None required for allocation; document which layers start at neutral zero and why.
