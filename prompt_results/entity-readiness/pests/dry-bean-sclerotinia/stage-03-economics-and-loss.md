# Stage 5-6: economic threshold, treatment and crop loss

## Stage 5 - Economic threshold and treatment

**Verdict: partial.**

| Gate | Verdict | Evidence |
|---|---|---|
| `economicThresholdPressure` live | pass (elsewhere) | Vertebrate floor `wildlife.ts:330`; inside `pestTreatmentDecision` (`pests.ts:996-1001`). **source-verified** |
| Treatment decision uses profile | pass | Scout advice and paid visits call `pestTreatmentDecision` with the resolved profile (`field-work-advisory.ts:176-181`, `info-economy.ts:707-715`). **source-verified** |
| Label/PHI/REI/buffer | pass | `spray_field` + `createSprayWorkOrder` legal blocks (`field-work.ts:364-446`; `registry-work-orders.ts:2036-2084`); harvest credit additionally requires a fungicide inside the flowering window (`crop-completion-harvest.ts:1035-1044`). **source-verified** |
| Charges 3,200¢/acre from state | fail | `weedCompletionCharges` skips every non-weed order (`agronomy.ts:776`); a fungicide is a `spray` order. The profile cost is never debited. **source-verified** |
| Caller-supplied cost/efficacy | low risk | Optional overrides exist in the internal API (`pests.ts:967-968`) but no production caller passes them. Low finding. **source-verified** |

## Stage 6 - Crop loss and quality

**Verdict: pass.**

| Gate | Verdict | Evidence |
|---|---|---|
| Surviving pressure reaches lot quality | pass | `diseaseFactor` is multiplied into `settledValueFactor` (`crop-completion-harvest.ts:1254-1266`). **source-verified** |
| Severe outbreak lowers grade/bushels | pass | `diseaseGrade` drops to `US No. 2` (or `sample` via `sclerotiniaTimingGrade`) when the severity/timing gates fail (`:1061-1073`). **source-verified** |
| Settled at every sale outlet | pass | The grade and value live on the lot, so every outlet enforces them. **source-verified** |

The 0.25 max loss is applied proportionally through
`diseaseSeverityYieldFactor`, unlike the weed floor semantics.
