# Stage 1 - Identity and terms

Verdict: **Pass** (source-verified). The policy is a typed persisted record whose deadlines, APH, price and premium come from catalog/state, and caller-supplied underwriting values are echoed rather than stored.

## Claims

| Claim | Evidence | Class |
| --- | --- | --- |
| Record shape and deadlines | `src/farmbench/engine/insurance-engine.ts#InsurancePolicy`; `#createInsurancePolicy` writes every supplied deadline | source-verified |
| Deadline authority | `src/farmbench/engine/calibrated-finance.ts#RMA_DEADLINES` (74/196/227/344, notice 3 days, adjuster hold 7) | source-verified |
| Deadline reader | `#policyDeadlineDay` reads the persisted policy field and returns null when absent | source-verified |
| Prevented-planting factor 0.55 band | `#preventedPlantingCents(acres, guarantee, factor=0.55)` and `#preventedPlantingCentsForCrop` via `#rmaPreventedPlantingFactor` | source-verified |
| Coverage levels and subsidy | `src/farmbench/tools/registry/insurance.ts#enroll_insurance` accepts 65/75/80/85 and reads `INSURANCE_RATES` | source-verified |
| Caller aph/price/rate/subsidy ignored | same handler: `ignoredArgs` for `aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct` | source-verified |
| Status exposes terms | `get_insurance_status` (`src/farmbench/tools/registry/observe.ts`) decodes policies and deadlines | source-verified |
| Flowers not insurable | `createInsurancePolicy` throws `NON_BUSHEL_LOT_CODE` for flower crops | source-verified |

## Trace

`enroll_insurance` (`insuranceToolEntries`, domain `insurance`, `M/A/E`) -> catalog profile + coverage -> `createInsurancePolicy` -> `state.insurance.policies` -> `get_insurance_status`/`get_observation`.

## Gaps

None.
