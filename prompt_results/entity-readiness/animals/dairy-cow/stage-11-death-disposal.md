# Stage 11 - Death, disposal and disease failure

**Status: Partially functional (source-verified).** Mortality removes head and value through one conservation-checked path, dead animals are refused at sale, and a mastitis surge, warm tank or HPAI hold produces durable observable state. A reportable HPAI quarantine is clearable by vet (milk hold remains), and no failure state outlives the vet path.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Mortality removes head/value once | tick/actions | `livestock-tick-helpers.ts#settleMortality`; `livestock-value.ts#removeHeadAndValue` | head, value, cohorts | status | mortality write-off | source-verified |
| Dead cows unsaleable | all outlets | `livestockSaleGate` `DEADSTOCK_NOT_SALEABLE`; `saleGateForHerd` dead checks | individuals | blocked ids | none | source-verified |
| Disposal priced | care/tools | `care.ts#CARE_TASK_SPECS.dispose`; `livestock-husbandry.ts#disposalCompoundCharge`; paid disposal retires rows | deadstock | notices | expense | source-verified |
| Mastitis surge / warm tank / HPAI are durable and observable | tick/sale | `mastitis`/`scc`, `tankTempC`, `milkHoldUntilTick`; notices `WARM_TANK`, `COOLER_FAILURE`, `DRY_OFF`; alerts | herd fields | observation | lost milk | source-verified |
| Withdrawn/heat-blocked cow cannot become a receivable | sale | `milkAndBlock` (WITHDRAWAL/TEMPERATURE/SCC), `milkHoldStatus`, `livestockSaleGate` | n/a | codes | no receivable | source-verified |
| Reportable disease not vet-clearable | `call_vet` | `clearHerdDisease` unconditional (see DC-08) | n/a | cleared | 8,000 c | source-verified |
| Invariants at Night | `end_phase` | `tick.ts#runTick` -> `invariants.ts#assertStateInvariants` -> `invariants-livestock.ts#assertLivestock` | validates | throws | n/a | source-verified |
| Sale-after-death rolls back | sale | gate refusal before `removeHeadAndValue`/ledger | none | refusal | none | source-verified |

## Trace

Deaths enter from the herd tick (daily, thermal, disease, overstock, predation) or actions (depopulate, euthanasia). Head and value are written down together; the deadstock gate refuses any sale until disposal. Disease orders persist on `herd.disease` and decay each Night; a vet visit can remove them early. Tank warmth and SCC persist on the herd and block milk until corrected.

## Findings

- **DC-08 (Medium):** HPAI quarantine clearable by vet - see stage 5.
- **DC-16 (Low):** no dairy fixed-seed guard-path reference is committed, so the failure paths are source-verified but not replay-verified (see stage 12).
