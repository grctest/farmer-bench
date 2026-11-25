# Stage 3 — Chore execution

## Stage verdict

Partially functional. All six named chores dispatch through one provider-visible tool with phase locks, species gating, cash checks, per-chore intervals and direct labor/cash postings; same-day `collect_eggs` repeats are guarded (source-verified; runtime not re-probed).

## Scope

Trace `perform_species_chore` with `herdId` and `choreId`/`chore` for `check_brooder`, `manage_litter`, `collect_eggs`, `hoof_check`, `parasite_check`, `walk_guardian_dogs`: M/A/E locks, species compatibility, cash, repeat interval and direct postings.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `perform_species_chore` at `src/farmbench/tools/registry/species-husbandry.ts:35-57` (phase `M/A/E`). | source-verified |
| Provider schema / fallback / aliases | Fallback admits `herdId`/`herd_id`, `choreId`/`chore`; `isSpeciesChoreId` validates the closed id set. | source-verified |
| Dispatcher validation | `validateToolArgs`; invalid chore → `UNKNOWN_TASK`; phase lock via `isToolAvailableInPhase` (`registry-types.ts:118-126`). | source-verified |
| Handler | `registry/species-husbandry.ts:44-55` resolves herd/chore and forwards `state.clock`. | source-verified |
| Engine mutation | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (:156-264): species gate, cash check, per-chore patch, care stamps via `recordCareTask` for `hoof_check`/`parasite_check`, egg product units, labor debit/cash credit via `postLedgerEntry`. | source-verified |
| Scheduler / Night caller | Synchronous handler; intervals enforced on `last*Day` stamps (same-day eggs → `PRECONDITION_FAILED` at :197-202). | source-verified |
| Persisted state / invariants | `speciesDetail` stamps, `productUnits`, `care` ledger; `invariants-extra.ts:439-453`. | source-verified |
| Observation | `get_species_status`, `get_herd_status.care` and due alerts reflect the new stamps. | source-verified |
| Ledger / NAV / scoring | Labor/cash posted once per chore; egg units become saleable after a `collect` lot is minted; herd health affects `livestockNavValueCents`. | source-verified |

## Positive path

A `manage_litter` call on a registered poultry herd charges 1,400 cents, raises litter condition by 20 points, stamps the day and +2 health.

## Negative / guard path

Wrong species → `WRONG_SPECIES`; low cash → `INSUFFICIENT_FUNDS`; repeat `collect_eggs` on the same day → `PRECONDITION_FAILED`; night phase hides the tool.

## Citations

`src/farmbench/tools/registry/species-husbandry.ts:35-57`; `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` (:83-126), `#performSpeciesChore` (:156-264); `src/farmbench/engine/care.ts#recordCareTask`; `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase`.

## Stage findings

- Other than intervals for `check_brooder`/`manage_litter`/`hoof_check`/`parasite_check`/`walk_guardian_dogs` (only eggs has an explicit same-day guard), no execution defect confirmed; Night lapse is stage 5.
