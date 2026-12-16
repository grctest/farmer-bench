# Stage 5 — Volume, energy and stage weights (domestic well)

Verdict: **Fully functional** [source-verified].

- `irrigationVolumeLitres` uses `LITRES_PER_ACRE_MM = 4,046.8564224` and rejects negative depth; `wellCapacityMm` = `capacityLpm × 1440 × condition × (1 − 0.25·drought) / (acres × L/acre-mm)`.
- `irrigationEnergyKwh` divides by efficiency (clamped 0.05..1) at 1.8 kWh/ML; `irrigationEnergyCostCents` prices at 12¢/kWh default (surface 11, reclaimed 10) in safe-integer cents.
- `irrigationStageWeight` uses `IRRIGATION_STAGE_WEIGHTS` (corn flowering 1.5, grain fill 1.25; soybean grain fill 1.4; planted/emergence 0.7) and `irrigationWindowAdvice` publishes the current weight and peak stages.
- Settlement (`applyIrrigateCompletion`) mutates persisted soil water, `usedMl` and the event/cost record.
- Trace: `water-rights.ts:785-930`, `:1649`.
