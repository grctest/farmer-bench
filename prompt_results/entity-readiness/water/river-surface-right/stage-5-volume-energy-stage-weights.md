# Stage 5 — Volume, energy and stage weights

## Result

**Functional.** Each calculation is a single exported authority with live callers; the numbers
match the prompt except for the pump-efficiency divisor (which is applied to energy and therefore
also to the tariff, see RS-08).

## Evidence matrix

| Check | Source symbol | Verdict | Evidence |
|---|---|---|---|
| Litres per acre-mm | `engine/water-rights.ts#LITRES_PER_ACRE_MM` | pass | `4_046.8564224` |
| Volume | `#irrigationVolumeLitres` | pass | `mm × acres × LITRES_PER_ACRE_MM`; rejects negative depth/acres |
| Well capacity mm | `#wellCapacityMm` | pass | `capacityLpm × 1440 × condition/100 × availability / (acres × LITRES_PER_ACRE_MM)` |
| Pumping energy | `#irrigationEnergyKwh` | pass | `volumeMl × energyKwhPerMl / clamp(pumpEff, 0.05, 1)` |
| Energy cost | `#irrigationEnergyCostCents` | pass | `round(kwh × price)`; safe-integer; accepts caller price only from persisted tariff |
| Tariff | `applyIrrigateCompletion` | pass | `right.energyCostCentsPerKwh ?? (surface → 11, reclaimed → 10, else 12)`; `buy_water_right` stores the catalog 11 |
| Stage weight table | `#IRRIGATION_STAGE_WEIGHTS` / `#irrigationStageWeight` | pass | corn `flowering` 1.5, `grain_fill` 1.25; soybean `grain_fill` 1.4; `planted`/`emergence` 0.7; `mature`/`failed` 0.5 |
| Window advice | `#irrigationWindowAdvice` | pass | weight, `inPeakWindow`, `peakStages`, `stageWeights`; published on `get_water_status` field rows and `fieldWaterBudgetView` |
| Weight reaches state | `applyIrrigateCompletion` | pass | `deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor`; `effectiveMm` is added to `field.soil.waterMm` and zone water |
| Charged volume | `applyIrrigateCompletion` | pass | `volumeMl`/`energyKwh`/`costCents` are metered from `appliedMm` (pre-weight), appended to `water.irrigationEvents`, and `right.usedMl` increments by `volumeMl` |
| Integer cents | `irrigationEnergyCostCents` + `IRRIGATION_EVENT.costCents` | pass | whole safe-integer cents; `assertWater` enforces `Number.isSafeInteger(costCents) && costCents >= 0` |
| Integer litres | `usedMl` | partial | `usedMl` and `volumeMl` are floats (invariant only requires finite non-negative); see RS-12 |

## Arithmetic worked example (source-derived)

Corn, 40 ac, requested `mm = 20` at flowering (`stageWeight 1.5`), uniformity 100 %, no setback:

- `volumeMl = 20 × 40 × 4046.856 / 1e6 = 3.2375 ML`
- `energyKwh = 3.2375 × 0.9 / 0.65 = 4.483 kWh`
- `costCents = round(4.483 × 11) = 49 ¢`
- `deliveryFactor = 1.5 → effectiveMm = 30 mm` delivered to `soil.waterMm` (clamped to field capacity)
- `wastedWaterMm` recorded and an `IRRIGATION_OVERAPPLICATION` notice if it exceeds field capacity.

## Findings referenced

- RS-08 (Low) — observation tariff omits the pump-efficiency divisor.
- RS-12 (Low) — float litres in `usedMl`/`volumeMl`.
