# Gate 02 - Immediate and stateful

**Verdict: Pass** (source-verified)

Every trigger stamps real, persisted entities - not a notice or advisory projection.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=report_disease`; `buy_livestock`; `manage_livestock action=feed`; `quarantine_herd`; `manage_bees action=treat` |
| Registration and availability predicate | Livestock domain prerequisite; `report_disease` is in `MANAGE_LIVESTOCK_ACTIONS`; `quarantine_herd` requires at least one herd |
| Handler | `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup`; `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#quarantineHerd`; `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat` |
| Engine mutation | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` writes `HerdState.disease`; `src/farmbench/engine/livestock-reportable.ts#orderStandstill` writes `disease` plus `controlZoneMiles`/`standstillRadiusMiles`; `#applyDairyHpaiMilkHold` writes `milkHoldUntilTick`; `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps`, `#appendMaterialVectorEpisode`; `src/farmbench/engine/livestock-health.ts#recordTreatment`; `src/farmbench/engine/bees.ts` treatment writer writes `honeyWithdrawalUntilTick` |
| Scheduler/Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` |
| Persisted state | `HerdState.disease = { pathogen, severity, daysRemaining, quarantined, controlZoneMiles?, standstillRadiusMiles?, withinHerdPrevalencePct? }`; `HerdState.treatments[]`; `HerdState.milkHoldUntilTick`; `HerdState.quarantineUntilDay`; `FarmState.healthEpisodes[]`; apiary `honeyWithdrawalUntilTick` |
| Observation/alert | `HERD_INFECTION`, `STANDSTILL_ORDER`, `MATERIAL_VECTOR_EXPOSURE` notices; `standstillStatus`; `get_herd_status`; `get_food_safety_status` |
| Recovery action | Vet, treat, vaccine, quarantine, depopulate, disposal |
| Buyer/disposal gate | `livestockSaleGate` reads `disease.quarantined`, `disease.controlZoneMiles`, `disease.standstillRadiusMiles`, `quarantineUntilDay`, material episodes; milk outlets read `milkHoldUntilTick` |
| Ledger/NAV settlement | State is carried in `FarmState` and hashed; NAV reads herd health/condition via `livestockNavValueCents`; treatments and vet post to ledger |
| Exact source symbol | `src/farmbench/engine/state/herd-care-state.ts#HerdDiseaseState`; `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` |
| Evidence class | source-verified |

## Proof

- A natural infection writes `disease` with severity `0.3`, `daysRemaining: 14`, `quarantined: true` and a seeded initial `withinHerdPrevalencePct` (`100 / max(1, head)`).
- A reportable order persists the calibrated standstill (`REPORTABLE_STANDSTILL_DAYS` 30; ASF/PRRS use `asfSwine.traceBackLockDays` 30), the ASF/PRRS 3-mile radius, the HPAI 6.2-mile poultry control zone, and a 14-day dairy HPAI milk hold.
- Bought-in quarantine is a persisted absolute day (`quarantineUntilDay`) that cannot be shortened by a second call (`Math.max`).
- The material-vector writer persists both a herd marker list and a farm-level `HealthEpisodeState` with a lot id and start date; the sale gate reads the farm-level episode.

## Caveats

- No runtime state dump was produced (no probe). The persisted shapes are read from the TypeScript declarations and writers.
- Whether a state is *correctly bounded* is gate 3, not this gate; F-04-04 and F-04-05 concern persistence of the stamped state, not the stamp itself.
