# Stage 4 — Thermal and hail

## Question

Confirm the temp delta feeds GDD/thermal quality and the swath value debits physical quality — with an observable effect, not just a stored number.

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell kernels` says `accumulateQualityTick` collects per-channel GDD-weighted quality samples and `closeDayCell` closes the day as `q_day = prod Q_c^s_c`, with a zero-GDD fallback to the unweighted thermal mean. `src/farmbench/engine/spatial/grid-tick.ts:22-25` says per-cell kernels reuse the agronomy magnitudes and the hail debit mirrors `1 - 0.5*hail` at cell scope.

## What works

- **Temp delta reaches GDD arithmetic:** `src/farmbench/engine/spatial/grid-tick.ts:480-486` computes `gddTick = max(0, (cellInputs.tMinC + cellInputs.tMaxC)/2 - baseTempC)/4`, and `cellInputs` carries `delta.tempDeltaC` via `#cellWeatherInputs:140-155`. Probe `s03-cell-symbols.ts`: hot/cold inputs `tMinC 10.5/9.5` and `tMaxC 25.5/24.5`.
- **Hail reaches physical quality in the live tick:** `grid-tick.ts:502` passes `physicalQuality: Math.max(0, 1 - 0.5 * delta.hailSwath01)`; `:514-515` writes it to `runningDayQ.physical`. Probe `s03-lod-hail.ts`: with an active `hail` event at day 100 the physical accumulator over 161800 cells was `160312.753` versus `161800` without hail.
- **The kernel math is correct in isolation:** `src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick:239-260` and `#closeDayCell:270-302` implement the weighted product and zero-GDD fallback; probe `s03-cell-symbols.ts` with `physicalQuality 0.581` at the peak swath cell produced `qDay 0.9471` vs `1.0` with no hail.

## What is broken or missing for an AI agent

- **The temp delta cancels itself out.** `grid-tick.ts:500` passes the literal `thermalQuality: 1`. `kernels.ts:247-249` adds `1 * gddTick` to the thermal sum and `:258` adds the same `gddTick` to the weight; `closeDayCell:291-293` divides sum by weight, so the thermal channel mean is `1` for every cell. Probe: `THERMAL tempDelta effect on qDay ... 1 1 equal? true`.
- **Zero GDD in a normal season.** Because realism planting leaves `field.cropStand` undefined, `cropId` is null at `grid-tick.ts:481` and `gddTick` is `0`; probe `s03-lod-hail.ts` reported `thermalWeight 0` in both hail/no-hail live ticks.
- **No thermal/hail outcome reaches the agent or the crop.** Night close is skipped (F1) and no tool reads `qDayByZone` (F5); `field.qDay` is read only by snapshot/hash code (F4).

## Fix

1. Replace the constant at `grid-tick.ts:500` with a per-cell thermal stress factor derived from `cellInputs` and the crop base/optimum, keeping GDD as the weight.
2. Supply `cropId`/`baseTempC` from the zone stand so GDD is nonzero (F1).
3. Close the day for zoned cropped fields and expose `qDayByZone`/thermal means through `get_grid_status` (F5); add a test that a temp-only delta changes the thermal channel.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts:480-505`, `:514-515`, `:625-629`; `src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick:239`, `#closeDayCell:270`, `#DEFAULT_SENSITIVITIES:305`; probes `s03-cell-symbols.ts`, `s03-lod-hail.ts`. Findings F1/F2/F5 in [findings-and-fixes.md](findings-and-fixes.md).
