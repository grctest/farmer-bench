# Stage 4 — Thermal and hail (do temp and swath reach quality?)

## Intent from the docs

- `lat.md/spatial-internals.md#Cell kernels` — `accumulateQualityTick` collects GDD-weighted
  quality samples; `closeDayCell` closes `q_day = prod Q_c^s_c`; a zero-GDD fallback exists.
- `lat.md/weather.md#Field weather` — hail and drift damage feed crop and spray outcomes.
- `lat.md/crops.md#Crop development` — thermal advance is gated and quality is a persistent
  daily product.

## What works (source-verified)

- **Thermal:** `cellWeatherInputs` returns `tMinC/tMaxC = round((dayT + delta.tempDeltaC)*10)/10`
  (`weather-field.ts#cellWeatherInputs`, :339-343). The tick uses them two ways:
  - `thermalQuality = clamp(min(heatStressFactor(cellInputs.tMaxC, upperTempC),
    frostStressFactor(soilTempC, 0)))` (`grid-tick.ts:1058-1065`).
  - `gddTick = max(0, ((tMin+tMax)/2) - baseTempC)/4` (`grid-tick.ts:1120-1126`), added to
    `layers.gddAccum` (:1130-1133) and passed as the thermal weight into
    `accumulateQualityTick` (:1159-1167).
  - `kernels.ts#accumulateQualityTick` multiplies the thermal sample by `gddTick` and adds
    `gddTick` to `weight.thermal` (:245-247, :256); `qualityChannelMean` divides by that weight
    with the unweighted fallback (:265-278). So the temp delta genuinely reaches the thermal
    channel and the Night close.
- **Hail:** `cellDelta` computes `hailSwath01` (:280-289) and the tick debits physical quality:
  `physicalQuality = clamp((1 - 0.5*delta.hailSwath01) * (1 - damage01))`
  (`grid-tick.ts:1156-1158`). That sample enters the `physical` channel via
  `accumulateQualityTick` (:1164) and therefore the closed `qDay`, which multiplies harvest
  yield/value (see [07-crop-and-spray-outcome.md](07-crop-and-spray-outcome.md)). The swath is a
  **real state mutation**, not a notice.
- `damage01` from `sprayDepositCell` compounds into the same physical channel (:1144-1155),
  so spray over-application and hail share one quality path.

## What is broken or missing for an agent

- **L3 — temperature delta shifts the level, never the range.** `cellWeatherInputs`
  (:341-342) adds the same `tempDeltaC` to both `tMinC` and `tMaxC`. A microclimate can move
  the whole diurnal band but cannot widen/narrow it; the GDD mean and heat/frost gates therefore
  only translate together. The profile's frost-pocket offset arrives through the same additive
  term (`boundedProfileTempDeltaC`, `weather-field.ts#boundedProfileTempDeltaC` :131-140).
- **M3 — the per-cell GDD raster dead-ends for crop development.** `layers.gddAccum` is written
  only at `grid-tick.ts:1131-1132` and `:1226`; its only readers are the opt-in reserved kernels
  (`src/farmbench/engine/spatial/reserved-kernels.ts:33,63,155`) and the diagnostic checksum.
  `src/farmbench/engine/agronomy.ts` has **no** `gddAccum`/`qDay` reference (grep: no matches),
  so stand/zone phenology is advanced by the scalar field weather path, not by the per-cell GDD.
  Per-cell thermal forcing reaches **yield at settlement** through the thermal quality channel →
  `qDay` → `gridQualityFactorFor`, but never advances the crop's stage/GDD. The docs'
  ("zoned crops develop ... at the same per-phase GDD cadence") describes the scalar zone path,
  not the raster one.
- Zero-GDD days fall back to the unweighted thermal mean (`kernels.ts#thermalFallbackUsed`), so
  a no-heat day still produces a quality sample rather than a zero — correct but distinct from
  "thermal forcing reached the stand".

## How to fix

- L3: extend `CellWeatherDelta` with separate `tMinDeltaC`/`tMaxDeltaC` (or a range-shaping
  factor) in `weather-field.ts#cellDelta`/`#cellWeatherInputs`, keeping the current additive
  behaviour as the default so seeds/hashes stay stable unless opted in.
- M3: if per-cell thermal truth is meant to drive development, have the agronomy/zone GDD
  step read the zone mean of `gddAccum` through the rollup cache instead of recomputing scalar
  GDD; otherwise document explicitly that the raster GDD layer is advisory and the settlement
  effect is the `qDay` multiplier only.

## Evidence

- **source-verified** caller chains:
  `weather-field.ts#cellDelta` → `grid-tick.ts#updateDirtyChunks:1002` → `cellWeatherInputs:1017`
  → `grid-tick.ts:1058-1065/1120-1133/1156-1167` → `kernels.ts#accumulateQualityTick` →
  `grid-tick.ts#closeNightChunks:1433` → `state.gridQuality` → `gridQualityFactorFor:274-287`.
- Negative evidence (grep): `agronomy.ts` has no `gddAccum`/`qDay`/`gridQualityFactorFor` use.
