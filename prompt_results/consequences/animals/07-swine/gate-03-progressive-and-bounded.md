# Gate 3 — Progressive and bounded (swine)

Repeated exposure worsens swine condition under explicit clamps and integer settlement rather than an instant arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated omission is repeated Nights with no corrective tool call | Night close argument schema |
| Registration/availability predicate | No registration needed; nightly discipline applies to every live herd | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` |
| Handler | Density ratio above 0.85 scales crowding cost; disease annual risk clamps density to `[0,2]` | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` |
| Engine mutation | Ration gaps depress gain and cull value via the price curve; 7-day switch penalty; creep/cold-wet risk for piglets | `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty`, `#assessColdWetNewborn`, `#assessCreepZone`, `src/farmbench/engine/livestock-breeding.ts#cullValueCents` |
| Scheduler/Night caller | Mortality settles integer head with carried debt; manure accrues per head per day | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`, `src/farmbench/engine/grazing.ts#penManureKgPerDay`, `#DAILY_MANURE_KG_PER_HEAD` |
| Persisted state | Health, condition, manure debt and mortality debt worsen monotonically under caps | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Escalating care, ration, disease and manure alerts track the trend with severity | `src/farmbench/engine/livestock-ration.ts#herdRationStatus`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Recovery action | Late correction pays full cost but keeps residual condition/grade loss | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Buyer/disposal gate | Progressive downgrade flows into the pork carcass grade, never a silent reset | `src/farmbench/engine/livestock-processing.ts#swineCarcassGrade`, `#swineCarcassGradeForHerd` |
| Ledger/NAV settlement | Feed/vet/manure/disposal costs post once each under integer cents | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
