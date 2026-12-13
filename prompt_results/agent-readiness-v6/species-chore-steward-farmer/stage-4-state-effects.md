# Stage 4 - State effects

Do litter condition, brooder temperature, egg units, care-ledger stamps and health deltas persist and reach production, welfare, saleable inventory or care reads? A stamp without a consumer is not an implemented effect.

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Effect | Writer | Persisted | Consumer | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- |
| Litter condition | `manage_litter` +20 (max 100), Night -decay | `speciesDetail.litterConditionPct` | Night low-litter health penalty; floor-egg contamination (`floorEggNightPatch`) | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`, `#LOW_LITTER_PCT` | source-verified |
| Brooder temperature | `check_brooder`: max(20, 33 - age) | `speciesDetail.brooderTempC`, top-level `brooderTempC` | Night expiry after 7 days and out-of-range health penalty | `#advanceSpeciesChoresNight` (`BROODER_TEMP_MIN_C`, `#BROODER_TEMP_MAX_C`, `#BROODER_HEALTH_PENALTY`) | source-verified |
| Egg units | `collect_eggs` draws the persisted bucket, mints `EGG-CHORE-<herd>-<year>-<day>` lot | `inventory`, `productUnits`, `productUnitsByProductId`, `speciesDetail.eggsCollectedDozens` | `sell_product product=eggs`; egg cold-chain Night pass; contamination disposal | `#performSpeciesChore`, `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN` | source-verified |
| Care stamps | `manage_litter` -> bedding, `hoof_check` -> foot_trim, `parasite_check` -> deworm, `water_yard` -> water | `herd.care.recentTasks` | `careStatus`, `herdIsNeglected`, welfare and health | `src/farmbench/engine/care.ts#recordCareTask`, `#careStatus`, `#herdIsNeglected` | source-verified |
| Health delta | every chore | `herd.healthPct` (capped 100) | mortality, welfare, production | `#performSpeciesChore` | source-verified |
| Guardian walk stamp | `walk_guardian_dogs` | `predation.guardianWalk*`, `speciesDetail.lastGuardianWalk*`, top-level `lastGuardianWalk*` | `guardianWalkReduction` -> `assignedGuardianReduction` -> `predationRisk` | `#guardianWalkReduction`, `src/farmbench/engine/predation.ts#assignedGuardianReduction` | source-verified |
| Mortality pickup stamp | `mortality_pickup` | `speciesDetail.lastChore*` | **none** | `#performSpeciesChore` | source-verified |

## Findings

- **F1 (High): the mortality-pickup stamp has no consumer** (see stage 3): 1,200 cents for a stamp nobody reads.
- **F3 (Low): the `collect_eggs` tool description contradicts the handler.** The description says "collect_eggs (counting only, no saleable lot)" while the handler mints a graded, origin-stamped egg inventory lot (`EGG-CHORE-...` with `valueCents: dozens * EGG_CENTS_PER_DOZEN`). Fix: update the description (or split counting from lot booking).
- Correct: litter, brooder, egg and care effects all have live consumers.
