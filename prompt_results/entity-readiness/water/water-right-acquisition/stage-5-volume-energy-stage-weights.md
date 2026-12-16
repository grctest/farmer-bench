# Stage 5 — Volume, energy and stage weights (water right)

Verdict: **Fully functional** [source-verified].

- `irrigationVolumeLitres` (4,046.8564224), `wellCapacityMm`, `irrigationEnergyKwh`, source-specific `irrigationEnergyCostCents` and `irrigationStageWeight` change persisted water and cash at completion, not just a notice.
- Trace: `water-rights.ts:785-930`, `#applyIrrigateCompletion`.
