# Stage 4 — Grade formation

Design intent: `harvestGrade` should consume test weight and protein to set the lot grade.

Current source: `harvestGrade` (`engine/harvest.ts:172-190`) accepts only `(moisturePct, testWeightLbPerBu, maxMoisturePct, minTestWeight)` — no protein. The harvested lot's grade is resolved at `crop-completion.ts:2230-2244` as `phiViolated ? 'sample' : (crackedDowngrade ?? maltingGrade ?? diseaseGrade ?? sproutGrade ?? quality.grade ?? harvestGrade(...))`, so protein reaches grade through `maltingGrade` (`:2233`), not through `harvestGrade`. Test weight bands: `US No. 1` ≥ 58, `US No. 2` ≥ 54 (`harvest.ts:188-189`); `light test weight` below the crop minimum (`:187`).

Verdict: **works, but F16-01 (High) is a documentation/API defect.** Fix: correct the prompt/doc wording to name both paths; do **not** add protein to `harvestGrade` (would double-count the malting factor). [source-verified]
