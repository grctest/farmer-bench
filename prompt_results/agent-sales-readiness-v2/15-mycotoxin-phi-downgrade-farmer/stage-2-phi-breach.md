# Stage 2 — PHI breach

Design intent: harvesting inside a spray interval must flag the lot and block or penalize its sale.

Current source: `phiViolated` is a **local variable** at `engine/crop-completion.ts:1698` (set `:1716`); it stamps `grade: 'sample'` at `:2230-2231` and persists `phiViolated: true` on the lot at `:2275`. `crop-zones.ts:951` records the post-PHI-by-construction case. No exported `crop-completion.ts#phiViolated` symbol exists. The sample grade flows to every grain outlet through `effectiveGradeForLot` (`drying.ts:803-831`) and is penalized by `GRADE_DISCOUNTS['sample']=0.15` (`grade-discounts.ts:45`).

Verdict: **penalty live, API defect.** F15-01 (High): fix by exporting `phiViolationDays(workOrders, fieldId, clock)` and citing the line ranges rather than a nonexistent symbol. [source-verified]
