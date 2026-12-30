# Stage 7 — Growth and monitoring

Verdict: **Partially functional (source-verified).** Growth and observation are live; the pollination multiplier reaches whole-field value but not whole-field tonnage (M-04).

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `get_field_status` (`get_crop_guide`, `advance_day`, `scout_field`) |
| Reachable | PASS | read-only |
| Executed | PASS | `agronomy.ts#createAgronomySystem` → `advanceCropStandTick`, `stageForStandGdd`, `quarterlyCropGdd`, `dailyQualityProduct` |
| Effective | PARTIAL | stage ladder `planted → emergence → vegetative → flowering → grain_fill (alias fruit set) → mature`; GDD gated by trafficability and soil temp; daily quality product; pollination affects harvest value and stand biologicalYield, but harvest settles `yieldPotential × cumulativeQuality` (pollination excluded) |
| Observable | PASS | field status publishes population, stage, GDD, `predictedFloweringDay`, `pollinationFactor`/`pollinationDeficit`, water/N stress, `yieldLimiters`, `explain` block, next enabling tool |
| Settled | PASS | daily quality and stand persist across ticks; quality history bounded |
| Repeatable | PASS | second season opens a new stand from the same catalog |

## Complete trace

- Stage: `phenology.ts#stageForGdd` (fractions), `stageForStandGdd` (vernalization guard, no-op for pumpkin); aliases published in `observability.ts` ("vine = vegetative, fruit set = flowering...").
- GDD: `gddForDay`, `quarterlyCropGdd` (growingSeasonShiftDays, solar modifier), `effectiveGddForDay`, `photoperiodFactor` (pumpkin is day-neutral; `photoperiodResponseClassForStand` returns neutral).
- Stand: `phenology.ts#createCropStand`; `advanceCropStandTick` (live; `advanceStandDayWithClimate` is test-only, L-01).
- Stress: `dailyQualityProduct` (six-channel geometric product, `sensitivitiesForCrop('pumpkin')`), `cumulativeQuality = seasonQualityIndex`.
- Pollination: `agronomy.ts` calls `canonicalPollinationFactor` only at `stage === 'flowering'` (line ~1435), stores on the quality tick; `phenology.ts:871-877` folds it into `biologicalYieldPerAcre` increment; **live harvest** uses `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` (`crop-completion-harvest.ts:752`, `yield.ts:29`) and does not read `stand.biologicalYieldPerAcre`; the zoned path does read `stand.biologicalYieldPerAcre` as a fallback (`crop-zones.ts:1288`). Harvest `settledValueFactor` multiplies `harvestPollination` (`crop-completion-harvest.ts:1408-1462`), so the pollination effect is ±15% on price per lb, not on pounds.
- Observation: `observe-views.ts` `harvestExplainView` publishes `pollinationPct`, `yieldLimiters`, `qualitySplit`; `observe-alerts.ts` publishes pumpkin frost alerts and the bloom-drift alert; field decision projection mirrors `pollinationDeficit`.

## Outstanding

- **M-04**: whole-field yield does not include pollination; only the zoned path picks up the accumulated biologicalYield. Economic effect is preserved only through value.
