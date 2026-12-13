# Findings and fixes

All findings are **source-verified** against current `src/farmbench`. Runtime behaviour **not re-probed**. Severity per the prompt rubric.

## F1 - High - `mortality_pickup` is a paid no-op

- Evidence: `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES.mortality_pickup` advertises "Collect and dispose of mortalities" at 1,200 cents; `#performSpeciesChore` has no `mortality_pickup` branch (the only references are the species-exemption and once-per-day guards), so the call pays the labour/cash ledger and writes `speciesDetail.lastChore*` only.
- Impact: the agent pays cash, and dead stock, care neglect and `DEADSTOCK_NOT_SALEABLE` are unchanged - materially misleading.
- Fix: route the chore through `recordCareTask(..., 'dispose')` plus the dead-individual retirement used by `husbandry_task task=dispose`, require dead stock (or a stale carcass) to exist, and keep the once-per-day guard.
- Positive regression: after `mortality_pickup` on a herd with a death, the disposal clock clears and the deadstock sale gate opens.
- Negative regression: with no dead stock the call returns `PRECONDITION_FAILED` and posts no cost.

## F2 - Medium - Chore intervals are advisory at execution

- Evidence: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` guards only the same phase tick (`lastChoreId` + year/day/phase); `intervalDays` is read only by `#speciesChoreAlerts` and `#advanceSpeciesChoresNight`.
- Impact: a chore can be repeated every phase, stacking health deltas and clearing neglect faster than the published routine, cash permitting.
- Fix: reject when `choreOrdinal(now) < lastChoreOrdinal(detail, choreId) + profile.intervalDays` (keeping `mortality_pickup`'s once-per-day rule).
- Positive regression: a second `parasite_check` on the same day returns `PRECONDITION_FAILED` without charge.
- Negative regression: the same chore after the interval succeeds.

## F3 - Low - `collect_eggs` description contradicts the handler

- Evidence: `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` describes "collect_eggs (counting only, no saleable lot)", while `performSpeciesChore` mints `EGG-CHORE-...` with `valueCents: dozens * EGG_CENTS_PER_DOZEN`.
- Fix: update the description to match (graded origin-stamped lot).
- Positive regression: description and result agree; negative regression: no change in behaviour.

## F4 - Low - Egg warm-storage haircut is unreachable for unplaced lots

- Evidence: `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` reads `stored.holdingTempC ?? EGG_SAFE_STORAGE_TEMP_C`; `performSpeciesChore` mints egg lots with only `storedYearIndex`/`storedDay`.
- Fix: stamp the holding temperature at collection (or remove the warm branch).
- Positive regression: eggs held at 15 C step the grade down at 7 days.
- Negative regression: cool-stored eggs keep their grade until the 21-day stale step.

## Prior-finding status

| Prior id | Claim | Current status |
| --- | --- | --- |
| F1 (prior, High) | Walk writes a `guardian_dog` control filtered by `predationRisk` | **Not reproducible**: no control is written; `assignedGuardianReduction` consumes the walk stamp. |
| - | `advanceSpeciesChoresNight` live caller | **Present**: `src/farmbench/engine/labor-system.ts` line 561. |
