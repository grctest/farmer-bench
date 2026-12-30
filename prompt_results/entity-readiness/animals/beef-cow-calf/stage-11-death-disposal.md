# Stage 11 — Death, disposal and disease failure

## Scope

Death from dystocia, disease or old age (lifespan 2,920 d); a calf can die
without colostrum or to disease; death removes head and saleable output;
invariants block a dead animal; diseased/withdrawn animals cannot bypass the
gate; disposal is observable and settles once.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Mortality settlement | `livestock-tick-helpers.ts#settleMortality` accumulates base, health, thermal, disease, neonatal, grazing, overstock, hazard and within-herd rates into a mortality debt; `removeHeadAndValue` retires head and book value; death movements are appended. | source-verified |
| Dystocia death | `dystociaAtCalving` (`livestock-husbandry.ts:628`) returns `calfLost`, and `advanceHerdForTick` adds a `death` movement for the lost calf and reduces `head`. | source-verified |
| Colostrum death | `colostrumMortalityInputs` feeds `neonatalMortality` into `settleMortality`; a missed window raises mortality. | source-verified |
| Age death | `SPECIES_GROWTH_CURVES.beef_cow_calf.lifespanDays = 2920` exists, but **no live beef mortality reader consumes it** (only cull classifiers for sheep/swine/dairy read lifespan; beef cull class reads open/BCS only). | source-verified |
| Deadstock gate | `livestock-sale-gate.ts#livestockSaleGate` refuses `DEADSTOCK_NOT_SALEABLE` when dead individuals exist; `saleGateForHerd` returns `DEADSTOCK_NOT_SALEABLE` for dead animal ids. | source-verified |
| Invariants | `state/invariants-livestock.ts#assertLivestock` validates herd quantities/health/records; `assertStateInvariants` runs on every `runTick` by default. `assertInventorySeams` checks weaned premium. | source-verified |
| Disposal | `husbandry_task action=dispose` (`care.ts`) plus `waste-system` disposal compounding (`disposalCompoundCharge`) settle dead stock; `predation` kills write death movements and disposal clocks. | source-verified |
| Bypass prevention | Every live/product outlet funnels through `livestockSaleGate`; no separate route skips quarantine/withdrawal/clinical sickness. | source-verified |
| Indemnity | Reportable-disease depopulation uses `depopulationPlan`/`DEPOPULATION_INDEMNITY_RATE`; once-keyed ledger markers prevent double payment. | source-verified |

## Findings in this stage

- **F-10 (Medium)** — old-age death for `beef_cow_calf` is not modelled: the
  `lifespanDays: 2920` constant has no live mortality consumer, and the beef
  cull path ignores age; combined with F-03 (no recorded age) a beef cow can
  never age out.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed (dispose, gate, invariants) | pass | source-verified |
| Reachable | pass | source-verified |
| Executed (mortality, death movement, removal) | pass | source-verified |
| Effective (head/value removed; dead not saleable) | pass (age death absent, F-10) | source-verified |
| Observable / recoverable (codes, notices) | pass | source-verified |
| Settled / durable (write-off once; invariants) | pass | source-verified |
| Repeatable | not probed | — |

**Stage outcome:** source-verified; one Medium gap on old-age mortality.

