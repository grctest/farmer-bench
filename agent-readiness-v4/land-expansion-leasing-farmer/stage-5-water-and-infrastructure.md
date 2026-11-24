# Stage 5 — Water and infrastructure (v4)

**Works.** The water-date crash is FIXED: `normalizeWater` writes `lastIrrigationDay` (`src/farmbench/engine/water-rights.ts:74,88-89`), so a next-day advance no longer throws. `buy_water_right`, `test_well`, `install_tile`, `register_infrastructure_asset`/`inspect`/`repair` and power/generator assets are reachable. **Fixed since v3:** `installTile` is now called from `src/farmbench/tools/registry/field-work.ts:1013` and `dailyTileDrainageMm` feeds the drainage helper (`src/farmbench/engine/tile-drainage.ts:167`).

**Fixed since v3 (LE-13 residual).** `buy_water_right` rejects `acres > field.acres` (`src/farmbench/tools/registry/water.ts:115-120`) and reads `energy_cost_cents_per_kwh` from the catalog source (`:35`). The frost ordinal in `water-operations.ts` still differs from `agronomy` (`=== now - 1`), so scheduled passes can bypass `checkIrrigationFeasibility` (LE-14 residual). Source-verified, runtime not re-probed.
