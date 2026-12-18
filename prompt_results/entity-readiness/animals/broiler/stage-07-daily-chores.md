# Stage 7 - Daily management chores: best and worst

**Verdict: partially functional.** Broiler-relevant chores exist and are paid actions with persisted stamps, but the brooder chore harms a well-managed flock and the mortality-pickup chore does not clear the disposal clock it is meant to serve. Findings: **BR-01 (High), BR-09 (Medium), BR-05 (Medium, cross-referenced)**.

Run identity as in `README.md`; no run was executed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `perform_species_chore` (`check_brooder`, `manage_litter`, `mortality_pickup`; `collect_eggs` is layer-only), `register_species_detail`, `get_species_status`; `manage_livestock action=feed/water`; `manage_predation action=hygiene`; `manage_livestock action=pen_cleaning`; routine procedures (`tag_id`, `pen_cleaning`). |
| Reachable | pass | Species detail is enabled free by registration or by the first chore; chores are priced 900-1,400 cents and phase-gated M/A/E. |
| Executed | pass | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` charges labour/cash and writes stamps/health; `#advanceSpeciesChoresNight` runs as a Night pass (`src/farmbench/engine/labor-system.ts#runNightDomainPasses`). |
| Effective | partial | `manage_litter` raises `speciesDetail.litterConditionPct` and records bedding care; `check_brooder` sets a temperature the assessor calls cold (BR-01); `mortality_pickup` records no `dispose` care task so compounding continues (BR-09). |
| Observable | pass | `speciesChoreAlerts` names due chores and their cost/health effect with `enablingTool` hints on the alert path; `get_species_status` lists detail and due count; `SPECIES_CHORE_MISSED` notices fire on the interval. |
| Settled | pass | Every chore posts a labour/cash ledger pair; care tasks are once per phase (`PRECONDITION_FAILED` on a second claim). |
| Repeatable | pass | Intervals are persisted and re-armed; a chore cannot be claimed twice in a tick. |

## Trace

| Step | Exact source symbol | Evidence class | Detail |
|---|---|---|---|
| Tool/schema | `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` | source-verified | Args `herdId`/`herd_id`, `choreId`/`chore`, `operatorId`/`operator_id`; `skill` echoed as ignored. |
| Availability | no domain prerequisite | source-verified | `stockOperatorQualified` gates the operator (owner qualifies with an empty id). |
| Handler | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` | source-verified | Species gate via `detailKindFor` (broiler -> poultry); one claim per chore per phase tick. |
| Engine mutation | `speciesDetail.*`, `brooderTempC`, `healthPct`, `productUnits`, care ledger | source-verified | Brooder stamp expires after 7 days in `advanceSpeciesChoresNight`. |
| Scheduler/Night caller | labor Night pass `advanceSpeciesChoresNight`; herd tick `herdDiscipline` for the brooder/ammonia consequences | source-verified | Routine livestock chores use the direct phase allowance, not work orders (`lat.md/scheduler.md`).
| Persisted state/invariants | `speciesDetail` bounded fields; care ledger bounded to 20 tasks | source-verified | - |
| Observation | `speciesChoreAlerts`, `get_species_status`, `SPECIES_CHORE_MISSED` | source-verified | - |
| Ledger/NAV | labour debit / cash credit per chore | source-verified | Chores are a cash cost, not a work-order capacity charge. |

## Findings

- **BR-01 (High)** - the brooder check is a net harm from about day 6 to day 20.
- **BR-09 (Medium)** - `mortality_pickup` does not record the disposal care task.

## Notes

- Best practice per docs: daily feed/water checks, bedding refresh, mortality pickup, prompt vet response, phase-capped chores.
- Worst practice: skipping chores raises `SPECIES_CHORE_MISSED` notices and misses the health delta; a wet/stale bed costs welfare and (through the predation seam) disease pressure.
- A blocked chore returns a specific code (`INSUFFICIENT_FUNDS`, `PRECONDITION_FAILED`, `WRONG_SPECIES`, `UNKNOWN_TASK`) without mutating state, so recovery is observable.
- Not re-probed: real chore outcomes.
