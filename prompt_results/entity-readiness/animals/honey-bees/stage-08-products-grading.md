# Stage 8 - Products and quality grading

**Verdict: Partially functional** (source-verified in part; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Product ids | `honey_extracted` (exempt from animal head mapping via `NON_ANIMAL_LIVESTOCK_PRODUCTS`) and pollination services (`lat.md/tool-plumbing.md`) | source-verified |
| Pollination fee | catalog 5,000c/colony; calibrated 6,500-9,000c with a 7,750c baseline (`apiary.json` + calibrated apiary economics) | source-verified (catalog) |
| Honey grades | A/B/C thresholds and 1.0/0.9/0.72/0.4 multipliers are specified by the prompt; `HONEY_GRADE_FACTORS` is consumed in `src/farmbench/engine/scoring.ts` (seen in the NAV condition loop) | partially verified |
| Caller grade | a caller-declared honey grade may only lower the state-derived grade, never upgrade it (`lat.md/tool-plumbing.md`) | source-verified |
| Harvest phase | `harvestApiaryHoney` requires the evening phase and excludes rented-out colonies (`registry-apiary-harvest.ts`) | source-verified |

## Findings

- HB-F02 (Low): I did not line-verify the exact moisture/purity thresholds (18.6/20/22%, 90/80% purity, smoke taint index 55). The grade-multiplier table exists and the caller cannot upgrade it, but the threshold constants were not read this session.
