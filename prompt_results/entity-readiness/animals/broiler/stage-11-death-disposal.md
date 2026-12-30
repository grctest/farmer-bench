# Stage 11 — Death, disposal and disease failure

## Scope

Normal mortality is 0.0007/day, but HPAI, predation and disease can end a batch. Verify routine mortality removes birds from inventory, a depopulation event removes the whole batch and applies the 6.2-mile control zone and pays indemnity once, `assertStateInvariants` prevents a dead or depopulated bird from remaining saleable or being sold twice, rejection codes are specific and non-destructive, and a withdrawn or diseased batch cannot be rerouted to a live-sale outlet to bypass the processing gate.

**Stage verdict: fully functional (source-verified).**

## Evidence matrix

| Check | Public tool/action — schema | Handler | Engine mutation / state | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Baseline mortality 0.0007/day | tick (Night) | `cohortDailyMortalityRate` -> `settleMortality` | integer head loss + mortality debt; `settleHerdBookValue` write-down | `get_herd_status` head | mortality write-off | `src/farmbench/engine/livestock-health.ts#cohortDailyMortalityRate`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` | source-verified |
| Heat/disease/predation mortality | tick | `thermalReserveForHerd`, `advanceHerdDisease`, `advancePredationNight` | `thermalMortality`, `diseaseMortality`, `hazardMortality`, fox raids on range | `HERD_ATTRITION` | write-down | `livestock-tick.ts`, `predation.ts#advancePredationNight` | source-verified |
| HPAI sets the control zone and standstill | Night disease draw; `manage_livestock action=report_disease` | `advanceHerdDisease`, `reportDisease` | `disease.controlZoneMiles = 6.2`, 30-day standstill; farm zone in `extendedSystems.diseaseControlZones` | HPAI alert names `report_disease` + `depopulate`; `CONTROL_ZONE_BLOCK` | n/a | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE` (`poultryHpai.controlZoneMiles: 6.2`), `livestock-reportable.ts#recordDiseaseControlZone` | source-verified |
| Whole-batch depopulation | `manage_livestock action=depopulate {all:true or head, reason}` | `depopulateFollowup` | `depopulationPlan` -> `removeHeadAndValue`; herd row removed at head 0 unless `poultryCycle` keeps a 0-head row | notice `DEPOPULATION_ORDER`; result `{headCount, remainingHead, indemnityCents}` | `cash` debit / `gov_payments` credit `round(valueRemoved * DEPOPULATION_INDEMNITY_RATE)`; `livestockWriteOffEntries` once | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan`, `registry-livestock-followups.ts#depopulateFollowup` | source-verified |
| Indemnity once | repeated calls | `depopulationPlan` | after removal head=0 -> `allowed:false` | `VALIDATION_ERROR` | no second credit | `depopulationPlan` | source-verified |
| Depopulated batch cannot gain/sell | tick / sale | `advanceHerdForTick` (feed head 0 -> no gain), gate, head checks | `head = 0` | `INSUFFICIENT_INVENTORY`/`VALIDATION_ERROR` | n/a | `advanceHerdForTick`, `registry-livestock.ts` head guard | source-verified |
| Deadstock never sold; disposal path | `manage_livestock action=sell` with dead ids; `husbandry_task action=dispose` | `liveHeadSaleGateBlock` dead-id scan; `dispose` | `DEADSTOCK_NOT_SALEABLE` (`domainCode`); paid dispose clears the dead rows | code + `enablingTool` | disposal cost | `registry-livestock.ts` dead-ids check, `livestock-sale-gate.ts#DEADSTOCK_NOT_SALEABLE`, `CARE_TASK_SPECS.dispose` | source-verified |
| Invariants guard | `runTick` / `assertStateInvariants` | `assertLivestock`, `assertPoultryState` | rejects invalid head/reserves/poultry batches; placed broiler requires an age stamp | invariant error (throws, tick fails closed) | n/a | `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState`, `#assertLivestock` | source-verified |
| Withdrawn/diseased cannot bypass via live sale | all outlets | shared `livestockSaleGate` + `saleGateForHerd` | `WITHDRAWAL_BLOCKED`/`QUARANTINE_BLOCK`/`CLINICAL_SICK` on live and processing outlets alike | codes + enabling tools | none | `src/farmbench/engine/livestock-sale-gate.ts`, `registry-livestock.ts#liveHeadSaleGateBlock` | source-verified |
| Disease accrues prevalence and mortality | Night detail | `advanceHerdDisease`, `withinHerdMortalityFor` | `withinHerdPrevalencePct`, capped nightly mortality share | `HERD_PREVALENCE` | write-down | `src/farmbench/engine/livestock-disease.ts`, `livestock-tick.ts#withinHerdMortalityFor` | source-verified |

## Trace

- **Exposed:** `manage_livestock action=depopulate|report_disease|standstill_status`, `manage_livestock action=move` (movement certificate), `manage_predation`, `husbandry_task action=dispose`.
- **Reachable:** an active reportable standstill is required for `depopulate`; `depopulationPlan` allows only when `standstillStatus.active`, reportable and a non-empty reason; the alert names both actions. `depopulate` with a missing/zero head or `all:false` returns `VALIDATION_ERROR` without mutation.
- **Executed:** the handler removes head/value, writes off livestock book value, pays the indemnity into cash and `gov_payments`, appends the `DEPOPULATION_ORDER` notice, and retains any `poultryCycle` row at zero head (so the flock cannot quietly resume growing — head 0 means zero feed need/gain and all sale paths reject).
- **Effective:** HPAI severity is 1 and the standstill is 30 days, the control zone 6.2 miles; the farm-level `DiseaseControlZoneState` persists even after the infected flock is depopulated and blocks other avian premises inside the radius; `predationRisk` can still take range birds; mortality is written down from `valueCents` (no fire-sale value).
- **Observable and recoverable:** the HPAI alert in `observe-alerts.ts` names `report_disease` then `depopulate`; `standstill_status` publishes `controlZoneMiles`/`daysRemaining`; rejection codes name enabling tools.
- **Settled and durable:** `postLedgerEntry` posts the indemnity once; the write-off uses the shared livestock-value entries; `assertPoultryState` rejects a placed broiler batch absent a herd age stamp.
- **Repeatable:** a fresh batch after depopulation runs through the identical paths; the control zone expires by `advanceDiseaseControlZonesNight`.

## Findings

None for this stage. (HPAI depopulation is intentionally operator-ordered; the natural draw and the zone are automatic — see the post-remediation note.)

## Regression scenarios

- **Positive:** simulate a positive HPAI draw on a broiler herd -> alert appears, `standstill_status` shows `controlZoneMiles: 6.2`, `report_disease` records the farm zone, `depopulate {all:true, reason:'HPAI'}` removes 2,500 head and credits the indemnity; a second `depopulate` fails.
- **Negative:** `depopulate` on a healthy herd -> `VALIDATION_ERROR`; `move`/sale of a poultry flock with an unresolved distance in a control zone -> `CONTROL_ZONE_BLOCK`; an animal marked `dead` cannot be sold (`DEADSTOCK_NOT_SALEABLE`); a depopulated 0-head flock cannot be sold or gain.
