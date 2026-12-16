# Stage 5 — Volume, energy and stage weights (river surface right)

Verdict: **Fully functional** [source-verified].

- `irrigationVolumeLitres` (4,046.8564224 L/acre-mm), `wellCapacityMm` (capacity × 1440 × condition × drought cut), `irrigationEnergyKwh`, `irrigationEnergyCostCents` (surface 11¢/kWh), `irrigationStageWeight` (corn flowering 1.5, grain fill 1.25; soybean grain fill 1.4; 0.7 early) all feed persisted soil water and cash at completion.
- Trace: `water-rights.ts:785-930`, `#applyIrrigateCompletion`.
