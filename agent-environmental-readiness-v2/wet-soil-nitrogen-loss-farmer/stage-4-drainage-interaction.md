# Stage 4 — Drainage interaction

**Design intent.** `lat.md/land-water.md#Drainage` says tile drainage changes waterlogging, trafficability and N-loss timing; the prompt asks whether drainage changes saturation and loss timing.

**Exposed / reachable / functional**

- `install_tile`, `repair_tile`, `set_drainage_outlet` are registered tools (`src/farmbench/tools/registry/field-work.ts:832`, `water-operations.ts`), and `get_drainage_risk` / `get_field_status` expose tile condition, blowout, waterway condition and effective drainage (`observability.ts:1057-1095`, `:280-300`).
- `drainedWaterloggingFactor` reduces the waterlogging yield debit on tiled fields (`src/farmbench/engine/agronomy.ts:976-978`, `tile-drainage.ts#drainedWaterloggingFactor` :193-219); `tileReopensField` can restore trafficability (`agronomy.ts:724-731`).
- `controlledDrainageRetention` is passed into `updateSoilWithFlux` as `drainageRetentionFactor` (`agronomy-field-weather.ts:207-211`), which reduces gravity drainage (`soil.ts:457-465`), so controlled drainage does change soil water modestly.

**Broken / missing for an AI agent**

- The **tile drainage coefficient never reaches the soil-water update.** `updateSoilWithFlux` supports `tileDrainageMm` (`soil.ts:466-478`), but `settleFieldWeatherAndSoil` does not pass it (`agronomy-field-weather.ts:203-211`). `dailyTileDrainageMm` / `tileDrainageForSoilWater` / `drainageNightEffects` (`tile-drainage.ts:136-168`, `:607-639`) have **no production callers** — only `tests/unit/w3-land-water.test.ts`.
- Therefore installing tile improves yield/trafficability readouts but does **not** lower the pre-drain WFPS that drives denitrification/leaching; the "timing of N loss" half of the stage is unwired.
- `get_drainage_risk`'s sediment readout uses `slopePct: 0` (`observability.ts:1162`), so drainage benefit is understated there too.

**Fix.** Compute `tileDrainageForSoilWater({field: field.drainage, waterMm: field.soil.waterMm, fieldCapacityMm: field.soil.fieldCapacityMm})` in `settleFieldWeatherAndSoil` and pass it as `tileDrainageMm` to `updateSoilWithFlux`, so drained fields shed water before the denitrification gate is evaluated.
