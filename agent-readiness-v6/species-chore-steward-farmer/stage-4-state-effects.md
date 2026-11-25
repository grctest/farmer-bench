# Stage 4 — State effects

## Stage verdict

Partially functional. Litter condition, brooder temp, egg units, care-ledger stamps and health deltas are written by `performSpeciesChore` and consumed by care/welfare reads and collection; the Night decay that should erode those effects never runs (source-verified; runtime not re-probed).

## Scope

Verify litter condition, brooder temperature, egg units, care-ledger stamps and health deltas persist and reach production, welfare, saleable inventory or care reads; a stamp without a consumer is not an implemented effect.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Chore execution tool M/A/E (`species-husbandry.ts#speciesHusbandryToolEntries`); reads `get_species_status`/`get_herd_status` in `*`. | source-verified |
| Provider schema / fallback / aliases | No caller-controlled effect values are accepted; chore id and herd id only. | source-verified |
| Dispatcher validation | `validateToolArgs`; closed chore id set. | source-verified |
| Handler | `performSpeciesChore` writes `speciesDetail` patches, `productUnits`, care stamps and health delta (:177-263). | source-verified |
| Engine mutation | `src/farmbench/engine/care.ts#CARE_TASK_SPECS`, `#recordCareTask` (:291-332), `#careStatus` (:231), `#herdIsNeglected` (:283); egg units are drawn into a saleable lot by `src/farmbench/tools/livestock/registry-livestock.ts#resolveProductUnitDraw` (:230-277). | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` maintains product pools; `advanceSpeciesChoresNight` never runs (SC-01). | source-verified |
| Persisted state / invariants | `speciesDetail` bounded fields (`litterConditionPct`, `eggsCollectedDozens`, `brooderTempC`, `lastChoreId`) validated at `invariants-extra.ts:439-453`. | source-verified |
| Observation | `get_species_status` returns detail plus collected egg units; `get_herd_status.care` and welfare reports consume care stamps. | source-verified |
| Ledger / NAV / scoring | Chore labor/cash posted; eggs reach cash only after `manage_livestock action=collect product=eggs` + `sell_product`; health/condition via `livestockNavValueCents`. | source-verified |

## Positive path

`collect_eggs` adds dozens to the flock pool, a later `collect` mints an egg lot and `sell_product product=eggs` settles cash; `hoof_check`/`parasite_check` stamp `foot_trim`/`deworm` care rows visible in `get_herd_status.care`.

## Negative / guard path

A stamp never silently credits cash; unregistered compatible herds are implicitly enrolled; low litter/brooder penalties are never applied because the Night writer is absent (SC-01).

## Citations

`src/farmbench/engine/species-husbandry.ts:177-263`; `src/farmbench/engine/care.ts#CARE_TASK_SPECS`, `#recordCareTask`, `#careStatus`; `src/farmbench/tools/livestock/registry-livestock.ts#resolveProductUnitDraw` (:230-277); `src/farmbench/engine/state/invariants-extra.ts` species-detail block (:439-453).

## Stage findings

- **SC-01 — High (stage 5):** without the Night pass, the persisted litter/brooder state never decays and low-litter penalties never apply, so the chore-steward's maintenance loop has no negative pressure.
