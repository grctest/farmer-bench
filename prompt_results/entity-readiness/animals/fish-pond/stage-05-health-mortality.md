# Stage 5 - Health, mortality and biosecurity

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Daily mortality | 0.005/day applied to persisted fish count in the aquaculture Night pass (`src/farmbench/engine/animal-enterprises.ts`) | source-verified |
| Non-negative | count arithmetic clamps at zero (`Math.max(0, ...)` pattern used across the pond helpers) | source-verified (pattern) |
| Compounding | poor water, overstocking and disease raise mortality through pond state | source-verified (fields) |
| Observable | pond status tool publishes population, health, season and grade forecast | source-verified |
| No label reset | health/mortality come from pond state, not a caller argument | source-verified |

## Findings

None new.
