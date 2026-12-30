# Stage 3 — Drainage feasibility and soil-water gates

**Stage verdict: Partially functional (source-verified).** All three live gates
are correct in isolation; the controlled-outlet retention term in
`tileDrainageForSoilWater` is sign-inverted.

## Trace

| Gate | Item | Evidence |
|---|---|---|
| Coefficient | `effectiveDrainageCoefficientMmPerDay(field)` = design × condition × blowout(0.15 if `tileBlowout`) × outlet(0.25 if `outletBlocked`) × `outletControlFactor` × `assetServiceFactor` (clamped 0..1) | `tile-drainage.ts:264-283` |
| Daily drain | `dailyTileDrainageMm(field, excessMm, hours)` = `min(excess, effective × min(1, hours/24))`; rejects negative/non-finite inputs | `tile-drainage.ts:287-299` |
| Soil-water seam | `tileDrainageForSoilWater` computes `excessMm = max(0, waterMm − fieldCapacityMm × (1 − retention))`, then `dailyTileDrainageMm` | `tile-drainage.ts:302-330` |
| Live caller | agronomy quarter-day flux: `tileDrainageForSoilWater({field, waterMm: soil.waterMm + precip, fieldCapacityMm, drainageRetentionFactor, hours: 6})`; applied once through `updateSoilWithFlux` (no double counting) | `agronomy-field-weather.ts:296-320`, `soil.ts:520-580` |
| Reopen gate | `tileReopensField(...)` returns false when not tiled, when `soilTempC < 2`, when span ≤ 0; otherwise compares surplus above the 0.95 trafficability threshold to `min(effective, gain-derived capacity)` | `tile-drainage.ts:469-509`, caller `agronomy.ts:1491-1505` |
| Night seam | `drainageNightEffects` exposes advisory `drainedMm` only (soil flux is the sole writer) | `tile-drainage.ts:905-945`, `automation.ts:334-400` |
| Asset derate | `assetServiceFactor` persisted from failed ditch/culvert/lane/entrance assets multiplies the coefficient | `infrastructure-service.ts#drainageAssetServiceFactor`, `tile-drainage.ts:277` |
| Rejections | `install_tile` frozen ground, already tiled, insufficient funds; drainage returns 0 for untitled/blocked every gate without throwing | `field-work.ts:1448-1460, 1590-1600` |

## Findings

- **F-03 (Medium)** — `excessMm = waterMm − fieldCapacityMm × (1 − retention)`
  lowers the drainable threshold as retention grows (controlled outlet drains
  when soil is below field capacity), which is the opposite of the documented
  "holds water in dry periods" and of `updateSoilWithFlux`
  (`gravityDrainage = excess × (1 − retention)`).
