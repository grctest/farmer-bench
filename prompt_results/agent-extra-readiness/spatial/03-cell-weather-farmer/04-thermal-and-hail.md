# 04 — Thermal and hail

Confirm the temperature delta feeds the GDD/thermal quality and the swath value debits physical quality.

## Source contract (grid tick)

In `updateDirtyChunks` (`src/farmbench/engine/spatial/grid-tick.ts`):

- `cellInputs.tMaxC` enters `heatStressFactor(cellInputs.tMaxC, input.upperTempC)` inside `thermalQuality` (`:1065-1071`).
- Frost uses the **field-level** `soilTempC` (`frostStressFactor(soilTempC, 0)`, `:1070`), not the cell temperature.
- `gddTick = max(0, (tMinC + tMaxC)/2 - baseTempC) / 4` from `cellInputs` (`:1127-1131`), added to `layers.gddAccum[cellIndex]` (`:1138`) and used as the thermal weight in `accumulateQualityTick` (`:1168`).
- `physicalQuality = clampQuality((1 - 0.5 * delta.hailSwath01) * (1 - damage01))` (`:1163-1165`), accumulated into `runningDayQ.physical` (`:1215`).
- `qDay = closeDayCell(...)` uses `DEFAULT_SENSITIVITIES` in `kernels.ts:324`: water 0.25, nutrient 0.20, thermal 0.20, pest 0.15, physical 0.10, management 0.10.

## Probe results

`probes/probe-04-hail-thermal-drift-outcomes.seed1.ts` (`.out`):

| Check | Result |
|---|---|
| Thermal delta → heat stress (33.2 °C day, corn upper 32 °C) | Δ−1 → 0.98, Δ0 → 0.88, Δ+1 → 0.78 |
| Thermal delta → GDD per tick | 4.40, 4.65, 4.90 for Δ−1/0/+1 |
| Live day 178 thermal channel | `thermal: 1` — seed-1 day 178 tMax (~30 °C) never crosses corn's 32 °C upper bound, so the delta is inert on that day |
| Hail swath → physical quality | swath centre (col 160) `hailSwath01 0.559` → `qDay` 0.947 → 0.916 (physical sensitivity 0.10 × 0.5 debit); outside cells unchanged at 0.947 |
| Zone rollup of hail | `gridQualityFactorFor(hailed, 'F-001', 'Z-01') = 0.942` — the single-cell 0.916 debit is diluted to a 0.942 zone multiplier |

## Live callers

- `heatStressFactor` / `frostStressFactor` — `grid-tick.ts:46` imports from `engine/yield.ts`.
- `closeDayCell` — `grid-tick.ts:1440` (via `closeNightChunks`) and `kernels.ts:324`.
- `gridQualityFactorFor` — `crop-completion.ts:1434`, `crop-completion-harvest.ts:735`, `observe-views.ts:4306`.

## Verdict

- **Thermal quality — wired, but asymmetric and mostly latent.** The heating side of the temperature delta reaches `thermalQuality`; the frost side ignores it (uses field `soilTempC`). In the sampled seed-1 mid-season window thermal quality is 1, so the delta has no effect on `qDay` unless a day crosses the crop's upper-temperature bound.
- **GDD — written, never consumed.** `layers.gddAccum` is written at `grid-tick.ts:1138` and by the opt-in `reserved-kernels.ts`, but no crop-development or harvest reader reads it. Zoned crop development uses the field-level `localWeather` (`agronomy.ts:2162-2163`), not the per-cell temperature.
- **Hail — reaches physical quality as designed.** The swath debit is live in the tick and reaches `qDay` with the documented 0.5 coefficient × 0.10 physical sensitivity (probe 4: 0.947 → 0.916 at a band cell).

## Fixes

1. Feed the cell temperature delta into the frost side too: call `frostStressFactor` with a cell-adjusted temperature (e.g. `soilTempC + delta.tempDeltaC`) so per-cell temperature affects both ends of thermal quality.
2. Either wire `layers.gddAccum` into zoned crop development (`crop-zones.ts#advanceZoneTick`) or remove it from the live default path to avoid an accumulator that looks authoritative but has no reader.
3. Publish `thermalQuality`/`heatStressFactor` inputs or the per-cell thermal mean per zone in `GridDayCloseReceipt` so an agent can see why `thermal` settled where it did.

