# Stage 1 — Machine authority (pivot seam)

Verdict: **Fully functional** [source-verified].

- `src/farmbench/engine/water-operations.ts#servicePivot` refuses a field with no irrigation system (`NO_IRRIGATION_SYSTEM` with `buy_water_right`), refuses insufficient cash, is idempotent at/above 100% uniformity (`ALREADY_CONTAINED`), and restores `PIVOT_SERVICE_GAIN` (8 points) for `PIVOT_SERVICE_COST_CENTS` (6,000¢).
- `pivotUniformityFactor` publishes the delivered-depth factor (≥85% → 1, else `max(0.5, 0.55 + pct/200)`).
- Trace: `water-operations.ts:629-700`, `water-rights.ts#pivotUniformityFactor`.
