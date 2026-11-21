# Stage 6 — Settlement

ET-deficit yield factors, waterlogging/drainage interaction, and pumping-energy postings (`prompt` section 3.6; `lat.md/crops#Yield and harvest`, `lat.md/land-water#Drainage`, `lat.md/finance#Ledger`).

## Intended behavior

`lat.md/crops:19-23`: yield is potential reduced by water, nitrogen, heat, frost, etc.; `[[src/farmbench/engine/yield.ts#WATER_STRESS_KY]]` and `[[src/farmbench/engine/yield.ts#etDeficitYieldFactor]]` price stage-specific ET deficits with `1 - Y/Ym = Ky*(1 - ETa/ETm)`; `waterStressFactor` is a 0-1 multiplier. `lat.md/land-water:27-31`: tile drainage improves waterlogging via `[[src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor]]`. `lat.md/finance:7-11`: every posting is double-entry.

## What works now (seed 1)

- **Pumping energy settles fully.** `applyIrrigateCompletion` posts a `utilities` debit / `cash` credit for `irrigationEnergyCostCents` and debits `finance.cashCents` (`src/farmbench/engine/water-rights.ts:917-934`). Probe after `WO-001`: ledger posting `Irrigate WO-001` with `costCents 54`, `energyKwh 4.48`, `volumeMl 1.62`, cash reduced accordingly.
- **Right usage and event history settle.** The same completion updates `rights[].usedMl`, appends a bounded `irrigationEvents` entry with `day`, and writes `lastIrrigationYearIndex`/`lastIrrigationDay` (`water-rights.ts:859-881`). The v2 water-date invariant crash is FIXED: `normalizeWater` now sets `lastIrrigationDay: water.lastIrrigationDay ?? day` (`water-rights.ts:89`); probe irrigation -> `end_day` produced no throw (IW-10).
- **Waterlogging / drainage interaction is wired.** `waterloggingStressFactor`, `drainedWaterloggingFactor`, and `lodgingStressFactor` feed the daily physical-quality channel in `src/farmbench/engine/agronomy.ts:842-853`; tile drainage installed via `install_tile` (`src/farmbench/tools/registry/field-work.ts:864`) changes the factor.
- **Stage weight reaches soil water.** `effectiveMm` (stage weight x uniformity x setback x VRI factor) raises `field.soil.waterMm` toward field capacity (`water-rights.ts:835-890`), so irrigation timing has a live channel into growth even though the Ky formula does not.

## What is broken or missing now

- **IW-03 HIGH — the ET-deficit / Ky math is unwired.** `etDeficitYieldFactor`, `WATER_STRESS_KY`, `kyForCropStage`, `waterStressFactor` (the yield.ts version) have no callers outside `src/farmbench/engine/yield.ts` and tests. The live crop water-quality channel is `1 - waterStress(cropNutrients.soil)` at `src/farmbench/engine/agronomy.ts:987-992`, where `waterStress` is the soil-moisture index from `src/farmbench/engine/soil.ts:434-441`. So the documented `Ky`-weighted stress response (including the irrigation stage weights in `IRRIGATION_STAGE_WEIGHTS`) never reaches yield directly; only the extra soil water from a well-timed pass does. `lat.md/crops:23` describes the Ky relation as if it were live.
- `etDeficitYieldFactor` is not exposed as a pre-computed estimate in any tool result, so the agent cannot see the predicted yield saving from a pass.
- The energy cost of irrigation is posted to `utilities` at completion, but `surface`/`reclaimed` source price differences (11/10 cents vs 12, `water-rights.ts:852-857`) are hard-coded rather than read from the catalog `energy_cost_cents_per_kwh` on the purchased source, weakening the source-choice economics.

## Exact fixes

1. Wire the documented yield response: compute a daily ETa/ETm ratio from soil water and weather in the agronomy field pass and fold `etDeficitYieldFactor(cropId, etActual, etPotential, stage)` into `waterQuality` at `src/farmbench/engine/agronomy.ts:987-992`, falling back to `1 - waterStress(soil)` when ET inputs are unavailable. Keep the fallback so no-irrigation runs stay bit-identical. Update `lat.md/crops#Yield and harvest` only after the wiring lands.
2. Expose `irrigationEnergyCostCents` and the predicted `etDeficitYieldFactor` delta in the `irrigate_field` result/dry-run (stage 3 fix) so pumping cost and yield saving are both visible before commitment.
3. In `applyIrrigateCompletion`, derive the electricity price from the source's catalog `energy_cost_cents_per_kwh` carried on the right/well rather than the hard-coded source-type mapping at `water-rights.ts:852-857`.
