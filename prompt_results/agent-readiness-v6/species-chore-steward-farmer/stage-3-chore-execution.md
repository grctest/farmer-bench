# Stage 3 - Chore execution

Does `perform_species_chore herdId choreId|chore` run `check_brooder`, `manage_litter`, `collect_eggs`, `hoof_check`, `parasite_check`, `walk_guardian_dogs` (and `mortality_pickup`) with phase locks, species compatibility, cash checks, interval behaviour and direct postings?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Engine | Persisted | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Exposed | `perform_species_chore herdId choreId/chore operatorId` | `speciesHusbandryToolEntries` order 94.7, phase `M/A/E` | - | - | `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` | source-verified |
| Operator | `operatorId` | `stockOperatorQualified` -> `OPERATOR_NOT_QUALIFIED` with `manage_workforce`; caller `skill` echoed | - | - | `src/farmbench/tools/registry/species-husbandry.ts` | source-verified |
| Valid chore | - | `isSpeciesChoreId` -> `UNKNOWN_TASK` | - | - | `src/farmbench/engine/species-husbandry.ts#isSpeciesChoreId` | source-verified |
| Species | - | `detailKindFor` -> `WRONG_SPECIES`; `mortality_pickup` exempt | - | - | `#performSpeciesChore` | source-verified |
| Cash | - | `cashCents < costCents` -> `INSUFFICIENT_FUNDS` | - | debit `labor` / credit `cash` | same | source-verified |
| Same-tick repeat | - | same chore in the same phase tick -> `PRECONDITION_FAILED` | - | - | same | source-verified |
| Interval | - | **not enforced at execution**: `intervalDays` is read only by `speciesChoreAlerts` and `advanceSpeciesChoresNight` | - | - | `#SPECIES_CHORES`, `#speciesChoreAlerts`, `#advanceSpeciesChoresNight` | source-verified |
| Chore branches | all | `check_brooder`, `manage_litter`, `collect_eggs`, `hoof_check`, `parasite_check`, `walk_guardian_dogs`, `repair_yard`, `water_yard` | per branch | cost posted for every call | `#performSpeciesChore` | source-verified |
| Mortality pickup | `mortality_pickup` | **no branch**: pays 1,200 cents, stamps `lastChore*`, no care task, no head/carcass change | `speciesDetail` | cost posted | `#performSpeciesChore`, `#SPECIES_CHORES` | source-verified |

## Findings

- **F1 (High): `mortality_pickup` is a paid no-op.** It is advertised as "Collect and dispose of mortalities", charges 1,200 cents, and writes only a stamp. It does not record a `dispose` care task, retire dead individual rows, or clear `DEADSTOCK_NOT_SALEABLE`, so an agent can pay it and remain blocked. Fix: route it through the real disposal path (`recordCareTask(..., 'dispose')` plus the dead-individual retirement used by `husbandry_task task=dispose`) and only charge when dead stock exists.
- **F2 (Medium): intervals are advisory at execution.** A chore can be repeated every phase while paying its cost and stacking `healthDelta` (e.g., `parasite_check` +3 health four times per day) and clearing neglect faster than the published interval. Only the same-tick duplicate is guarded. Fix: enforce `lastChoreOrdinal + intervalDays` in `performSpeciesChore` (with an explicit override for `mortality_pickup`'s once-per-day rule).
- Correct: phase lock `M/A/E`, species compatibility, cash check, direct labour/cash posting, and same-tick idempotency are all real.
