# Gate 01 - Triggerable and reachable

**Verdict: Pass** (source-verified)

Infection, movement and exposure all have live public-tool or Night callers. No prose-only outbreak is relied on.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `buy_livestock` (`speciesId`, `head`, `housing`, `lactating`, `daysBred`); `manage_livestock` actions `feed`, `movement`, `report_disease` (`pathogen`, `standstillDays`, `severity`), `standstill_status`, `depopulate` (`head` or `all`, `reason`), `treat`, `call_vet`, `milk_screen`; `quarantine_herd` (`herdId`, `days`); `manage_bees` (`treat`); `collect_waste` / `contain_spill`; `clear_honey_residue`; `dispose_contaminated_eggs` |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` assembled from `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` and siblings; `#availableToolsForState` applies phase plus `prerequisite: 'livestock'` and `LIVESTOCK_ONLY_TOOLS` (`send_to_processing`, `sell_product`, `mix_tmr`, ...) until `hasDomain(state, 'livestock')`; `sell_product` also opens for value-added inventory. `quarantine_herd` is `available: state.livestock.length > 0`, phase `M/A/E`. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`; `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` (`collect`,`water`,`sell`,`milk_screen`); `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup`, `#movementFollowup`, `#depopulateFollowup`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` (`treat`); `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat`; `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` |
| Engine mutation | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (Night natural draw), `#vaccinateHerd`; `src/farmbench/engine/livestock-reportable.ts#orderStandstill`; `src/farmbench/engine/livestock-movements.ts#appendHerdMovement`, `#issueMovementCertificate`, `#transferMaterialVectorExposure`, `#appendMaterialVectorEpisode`; `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision`; `src/farmbench/engine/livestock-health.ts#recordTreatment` |
| Scheduler/Night caller | `src/farmbench/engine/livestock.ts#createLivestockSystem` -> `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (`advanceHerdDisease` only when `night`); `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight`; `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` for species chores and herd work |
| Persisted state | `HerdState.disease` (`src/farmbench/engine/state/herd-care-state.ts#HerdDiseaseState`), `HerdState.treatments`, `HerdState.vaccinations`, `HerdState.movements`, `HerdState.materialVectorEpisodeIds`, `HerdState.evasionMarker`, `HerdState.quarantineUntilDay`, `HerdState.milkHoldUntilTick`, `HerdState.antibioticScreenPositive`; `FarmState.healthEpisodes` (`src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`) |
| Observation/alert | `HERD_INFECTION`, `HERD_PREVALENCE`, `MATERIAL_VECTOR_EXPOSURE`, `AVIAN_EVASION`, `STANDSTILL_ORDER`, `DISPOSAL_COMPOUND` notices from `src/farmbench/engine/livestock-tick.ts` / follow-up tools; `get_herd_status`; `biosecurity:standstill:<herd>` alert; `standstillStatus` readout |
| Recovery action | `manage_livestock action=call_vet` (after `issue_vet_script`), `treat`, vaccination through `run_herd_diagnostic`/`schedule_health_programme`, `quarantine_herd`, `depopulate`, `manage_feed_safety dispose`, disposal chores |
| Buyer/disposal gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` at auction, processor delivery, product sale, live cull, `cull_livestock`, `send_to_processing`; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`/`#sharedOutletLotBlock`; `#apiarySaleBlocked` |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`/`#postOnceKeyedLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`; herd value through `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` |
| Exact source symbol | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Evidence class | source-verified; committed-artifact for the published reachability claims in `lat.md/livestock-systems.md` |

## Proof

- The natural infection draw is on the Night path, not an advisory: `advanceHerdForTick` calls `advanceHerdDisease` when `night` and folds `newInfection` into a `HERD_INFECTION` notice. Risk is a converted annual hazard (`1-(1-annualRisk)^(1/365)`) with density, housing, vaccination and programme factors.
- Non-HPAI reportable pathogens are directly triggerable through `report_disease`; HPAI needs a live outbreak, any existing disease record or an approved evidence artifact.
- Contaminated material is triggerable through the public `feed` action: `transferMaterialVectorExposure` derives exposure only from persisted lot state (`resolveMaterialVectorExposure`), then writes the herd marker and farm episode.
- Movement is triggerable through `manage_livestock action=movement`; an unreported move under HPAI standstill is reachable only for an avian flock and leaves an `evasionMarker`.
- Purchase is triggerable through `buy_livestock`, which appends a `purchase` movement (arrival standstill) and can be given a bought-in quarantine through the separate `quarantine_herd` tool.

## Caveats

- No run was executed. The natural draw is probabilistic, so reachability rests on the live caller and the public tools, not on an observed outbreak.
- `lat.md/livestock-systems.md` states poultry HPAI is operator-ordered under `standard` and only naturally drawn under `realism_v1` with `poultryHpaiDrawEnabled`; `advanceHerdForTick` passes `poultryHpaiDrawEnabled: true` unconditionally, so in this single-mode repository the natural poultry draw is live.
