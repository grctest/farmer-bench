# Stage 6 - Cash-crop interplay (competition, N, residue)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `plant_intercrop`, `terminate_intercrop`, field reads registered. |
| Reachable | pass | Active companion or terminated residue. |
| Executed | pass | `src/farmbench/engine/agronomy.ts#createAgronomySystem` reads `intercropFactor` for the early competition window; termination writes soil N and residue consumed by the nutrient/uptake path (`src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`).
| Effective | pass | The competition multiplier is applied only while `age <= 60` then returns 1; termination N enters the soil pool and residue returns to the organic pools.
| Observable / recoverable | pass | Status publishes the quality factor and N credit.
| Settled / durable | pass | Soil pools persist under the nutrient mass balance.
| Repeatable / economical | pass | Per-season cycle.

## Trace

- Engine: `intercropFactor`, `createAgronomySystem`, `applyCropNutrientUptake`, `applyNutrients`.
- Persisted state: soil pools, residue.
- Ledger/NAV: yield -> growing crop value.
- Exact symbols as above.

## Notes

No defect found in the competition window itself; the credit-composition difference is stage 4 (F-60-02).
