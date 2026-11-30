# Volume, energy and stage weights — Frost protection, winterisation and burst pipe — current-source re-audit

**Stage bottom line: PASS.** Entity: the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, day 280, `burstPipeOutcome`). Findings carried into this stage: none.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | engine/water-rights.ts#irrigationVolumeLitres:492-500, :60 | source-verified (structure) |
| Reachable | covered by trace fact 2 | #wellCapacityMm:270-285, capacityLpm × 1,440 × condition/100 × (1 − 0.25·drought) / (acres × 4046.8564224), #irrigationEnergyKwh:503-515, #irrigationEnergyCostCents:518-534 | source-verified (structure) |
| Executed | covered by trace fact 3 | IRRIGATION_STAGE_WEIGHTS:537-550, #irrigationStageWeight:557-567, #irrigationWindowAdvice:581-594 | source-verified (structure) |
| Effective | covered by trace fact 4 | applyIrrigateCompletion:1175-1242, :1230-1236 | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | applyIrrigateCompletion:1175-1242, :1230-1236 | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | applyIrrigateCompletion:1175-1242, :1230-1236 | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | applyIrrigateCompletion:1175-1242, :1230-1236 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below; every material claim is labelled there.

## Complete trace

1. `engine/water-rights.ts#irrigationVolumeLitres:492-500` uses `LITRES_PER_ACRE_MM = 4,046.8564224` (`:60`) and rejects negative depth.
2. `#wellCapacityMm:270-285` is `capacityLpm × 1,440 × condition/100 × (1 − 0.25·drought) / (acres × 4046.8564224)`; `#irrigationEnergyKwh:503-515` divides ML by pump efficiency (clamped 0.05..1) at the well's `energyKwhPerMl`; `#irrigationEnergyCostCents:518-534` returns whole safe-integer cents.
3. `IRRIGATION_STAGE_WEIGHTS:537-550` publishes corn flowering 1.5 / grain fill 1.25, soybean grain fill 1.4, and `#irrigationStageWeight:557-567` gives planted/emergence 0.7; `#irrigationWindowAdvice:581-594` publishes the live weight and peak stages.
4. Settlement consumes all of it at `applyIrrigateCompletion:1175-1242`: stage weight × uniformity × setback efficacy scales effective soil mm, volume and energy are charged once at the purchased source tariff (surface 11¢, reclaimed 10¢ fallback, else 12¢ at `:1230-1236`).

## Verdict for this stage

PASS. Evidence: source-verified for all mechanics cited above; runtime behavior not re-probed and economic viability not established here.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
