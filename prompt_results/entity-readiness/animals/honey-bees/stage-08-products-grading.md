# Stage 8 - Products and quality grading

**Verdict: Fully functional** (source-verified; not runtime-probed; enhanced - the honey-grade thresholds are now verified).

| Gate | Evidence | Class |
|---|---|---|
| Product ids | `honey_extracted` (exempt from animal head mapping via `NON_ANIMAL_LIVESTOCK_PRODUCTS`) and pollination services (`lat.md/tool-plumbing.md`) | source-verified |
| Pollination fee | catalog 5,000c/colony; calibrated 6,500-9,000c with a 7,750c baseline (`apiary.json` + calibrated apiary economics) | source-verified (catalog) |
| Honey grades | A at moisture <= 18.6% and purity >= 90%, B at <= 20% and >= 80%, C at <= 22%, else processing; multipliers 1.0/0.9/0.72/0.4 (`src/farmbench/engine/apiary-quality.ts#honeyGrade`, `:151-169`); smoke-taint onset index 55 (`:51`), with downgrades above 8 and 25% taint (`:160-163`) | source-verified |
| Caller grade | a caller-declared honey grade may only lower the state-derived grade, never upgrade it (`lat.md/tool-plumbing.md`) | source-verified |
| Harvest phase | `harvestApiaryHoney` requires the evening phase and excludes rented-out colonies (`registry-apiary-harvest.ts`) | source-verified |

## Findings

- HB-F02 (Low) - **invalidated in the enhancement pass**: the exact moisture/purity thresholds, multipliers and smoke index were line-verified in `apiary-quality.ts:51`, `:151-169`, and are consumed at harvest (`registry-apiary-harvest.ts:258`) and sale (`registry-livestock-sales.ts:199`). No code change is needed.
