# Stage 11 - Death, disposal and disease failure

**Status: Partially functional (source-verified).** Mortality removes head and value through one conservation-checked write-down, dead animals are refused at every sale outlet, and disposal is priced. A reportable-disease lock can be erased early by a vet visit (SW-H1), and no ASC/PRRS failure state outlives that.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Mortality removes head/value once | tick/actions | `livestock-tick-helpers.ts#settleMortality`; `livestock-value.ts#removeHeadAndValue` (re-apportions, asserts conservation) | `herd.head`, `valueCents` | `get_herd_status` | mortality write-off | source-verified |
| Dead stock unsaleable | all outlets | `livestockSaleGate` `DEADSTOCK_NOT_SALEABLE`; `saleGateForHerd` dead/status checks; `registry-livestock.ts#DEADSTOCK_REJECTION_CODE` | individuals | blocked ids | none | source-verified |
| Disposal is a priced path | care/tools | `CARE_TASK_SPECS.dispose` (2,500 c); `livestock-husbandry.ts#disposalCompoundCharge`/`#DISPOSAL_COMPOUND_CAP_CENTS`; paid disposal retires dead rows | deadstock state | notices | expense | source-verified |
| Disease failure is durable and observable | tick | `advanceHerdDisease` (persisted severity/prevalence/daysRemaining), `HERD_PREVALENCE` notice, quarantine; `clinicalSick` hold | disease record | alerts | health/mortality | source-verified |
| Reportable lock cannot be silently cleared | `call_vet` | `clearHerdDisease` unconditionally (see SW-H1) | n/a | cleared disease | vet fee | source-verified |
| Invariants run at Night close | `end_phase` | `tick.ts#runTick` -> `state/invariants.ts#assertStateInvariants` -> `invariants-livestock.ts#assertLivestock` | validates state | throws | n/a | source-verified |
| Sale after death rolls back | sale | gate refusal happens before `removeHeadAndValue`/ledger in every outlet | none | refusal | none | source-verified |

## Trace

Deaths come from the tick (daily, thermal, disease, overstock, predation) or an
action (depopulate, copper for sheep; swine has no copper path). `settleMortality`
writes head and value down together; individuals are marked; the deadstock gate
refuses sale until disposal. Reportable orders persist on `herd.disease` and decay
nightly, but the vet path can remove them early.

## Findings

- **SW-H1 (High):** reportable lock cleared early by vet visit - see stage 5.
- **SW-M5 (Medium):** radius fails open for a second swine herd - see stage 5.
