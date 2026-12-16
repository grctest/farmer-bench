# Stage 2 — Bunch revenue by grade (flower enterprise)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Grade ladder | `FLOWER_GRADES` florist_a/b/c/cull; `GRADE_DISCOUNTS` 0 / 0.08 / 0.22 / 0.65 | Pass |
| Grade ordering | a > b > c > cull by discount; `worstGrade` resolves stacked grades | Pass |
| Grade from state | `evaluateFlowerQuality`/`flowerHarvestGrade` derive grade from persisted stand health, damage, heat; Night decay downgrades |
| Settlement price | `settledLotPriceCents` with the persisted lot grade and market price; book value cannot exceed the grade-adjusted quote | Pass |
| Caller price | Price aliases ignored/echoed; `settle_florist_demand` ignores `priceCents`/`price`/capacity/headroom | Pass |
| Same truth at outlets | `florist_direct` accepts a/b/c, `flower_cull` only cull; unit/grades checked before cash | Pass |

Trace: `settleFloristDemand` → `settledLotPriceCents`; `sell_direct` channel gates. No finding.
