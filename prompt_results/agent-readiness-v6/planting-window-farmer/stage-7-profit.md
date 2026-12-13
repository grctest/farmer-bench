# Stage 7 - Profit and repeatability

Whether on-time planting is rewarded and late planting punished through yield, replant cost and coverage rather than caller labels; second season path; terminal invariants and scoring. Evidence **source-verified**; no run executed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| On-time reward | Planting-date yield factor peaks in the optimum window and declines outside it | `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`; `crop-completion.ts:826` | source-verified | Pass |
| Late punishment | Late planting lowers the yield factor, can void coverage at the final date, and reduces remaining GDD | `timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`; `crop-completion.ts:836-841` | source-verified | Pass |
| Replant cost | Replanting consumes seed, work-order cost and time; failed replants are non-destructive | `registry-work-order-planting.ts`; `crop-completion.ts#applyCropWorkOrderCompletion` | source-verified | Pass |
| Coverage economics | Premium costs and prevented-planting/indemnity proceeds post through Night | `insurance-night.ts#insuranceSettlementNight`; `lending-night.ts:116` | source-verified | Pass |
| Caller labels | No caller can declare a final-planting override, planting day for advice, or rain for crusting; each is rejected or echoed | `registry-work-order-planting.ts:1277-1288`; `observability.ts:2763-2766` | source-verified | Pass |
| Heat/flowering | Flowering heat loss reaches yield and grade | `crop-kill-gates.ts:174`; `phenology.ts#dailyQualityProduct` | source-verified | Pass |
| Second season | The window curves and phenology are year-relative; a second season repeats the same paths with new calendar days | `phenology.ts`; `timing-curves.ts` | source-verified | Pass |
| Terminal scoring | NAV reads persisted crop, inventory, cash and receivables | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` | source-verified | Pass |
| Invariants | Crop stand, insurance and programs seams are validated each tick | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `#assertInsuranceState` | source-verified | Pass |
| 365-day terminal run | No fixed-seed persona run was executed; no terminal state, profit or NAV is claimed | - | not re-probed | Not verifiable |

## Economic result

**Not verifiable.** The timing curves are source-wired into yield, quality and coverage, but no fixed-seed 365-day run was executed. Neither the reference farm nor one seed establishes this persona's profitability.
