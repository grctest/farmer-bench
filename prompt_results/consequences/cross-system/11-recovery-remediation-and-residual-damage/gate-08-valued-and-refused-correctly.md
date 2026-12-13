# Gate 8 — Valued and refused correctly

Re-sale and collateral consume post-recovery grade/condition and residual damage; no premium relabel or weaker outlet. Evidence class: **source-verified**.

| Case | Verdict | Evidence |
|---|---|---|
| Repair then resell | **Fail** | `machineSaleQuoteCents` correctly reads post-repair condition, but the repair that produced it can cost 1 cent at condition 0 (F11-01), so the residual loss is erased for free. |
| Dry then grade | **Pass** | `effectiveGradeForLot` reads persisted post-dry grade; `gradeDiscountFromPriceCents` applies the canonical table; drying fee is real. |
| Replant after window | **Pass** | `applyPlantCompletion` folds planting-day fitness; field history keeps the failed stand. |
| Partial cull / block removal | **Pass** | `removeHeadAndValue` conserves value; `removeBlock` salvage tracks carried NAV and refuses liened structures. |
| Treat then sell | **Pass** | Withdrawal gate blocks; history remains. |
| Clean one of two sprayers | **Pass** | `cleanSprayer` recomputes field value from remaining machines. |
| Sale-side spray residue refusal | **Fail** | `sprayResidueRefusal` has no caller (F11-02), so a contaminated lot is not refused at any outlet by that gate. |
| Failed residue test | **Pass with gap** | `lotConsumptionBlock` refuses the lot at shared outlets; nav writes down; but no verified re-sample path exists (F11-03) unlike honey's `clearApiaryResidueViolation`. |
| Caller grade/condition override | **Pass** | `callerAttestationIgnoredArgs` and `LOT_OUTLET_OVERRIDE_KEYS` echo; repair derives gain from state. |
| Year rollover | **Pass** | No clearing path (gate 5). |

## Verdict

Gate 8 does **not** fully pass: F11-01 and F11-02.
