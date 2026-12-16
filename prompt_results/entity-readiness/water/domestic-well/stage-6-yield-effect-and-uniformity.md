# Stage 6 — Yield effect and uniformity (domestic well)

Verdict: **Partially functional** [source-verified].

- Live: `src/farmbench/engine/soil.ts#waterStress` reaches stand yield. Advisory: `src/farmbench/engine/yield.ts#waterStressFactor` has no production caller (confirmed by grep); `timing-curves.ts#lodgingLossFactor` is also advisory.
- `pivotUniformityFactor` (≥85% → 1, else `max(0.5, 0.55 + pct/200)`), `walkPivotInspection` → `inspect_pivot`, `setVariableIrrigation`/`variableIrrigationFactor` and noisy `sensorIrrigationAdvice` → `schedule_irrigation` are wired.
- A clogged pivot lowers delivered depth and therefore retained water and yield through the live path.
- **Gap WATER-C (Medium)**: the surface drought cutoff is applied only at purchase/selection, not in feasibility or settlement for an already-held right (prompt RS-01/IEW-01); the well receives only the 25% capacity cut. A surface right keeps full annual volume in a drought that should zero it.
- Trace: `soil.ts#waterStress`, `water-rights.ts#pivotUniformityFactor` (910), `water-operations.ts`, `catalog/water.ts:63-79`.
