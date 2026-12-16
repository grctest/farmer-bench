# Stage 3 — View versus writer (pivot seam)

Verdict: **Fully functional** [source-verified].

- `fieldWaterBudgetView` only reports rights, used ML, well capacity and window advice; it is a pure reader exposed on `get_field_status`.
- Only `applyIrrigateCompletion` writes field water, `usedMl` and the irrigation event. The seam's single-writer rule holds (prompt SF-03 drift corrected).
- Trace: `water-rights.ts#fieldWaterBudgetView` (2091), `#applyIrrigateCompletion` (1649).
