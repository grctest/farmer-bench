# Stage 3 — Registration and chores

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`register_species_detail`, `perform_species_chore` for `hoof_check`/`parasite_check` and `walk_guardian_dogs`, `manage_livestock feed/water/minerals`, `husbandry_task`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `register_species_detail`, `perform_species_chore` (hoof_check/parasite_check/walk_guardian_dogs), `manage_livestock feed/water/minerals`, `husbandry_task` each registered once. | source-verified |
| Reachable | `register_species_detail`/`perform_species_chore`/`get_species_status` (species-husbandry.ts:21/39/77); `manage_livestock` (livestock.ts:85). | source-verified |
| Executed | sheep/goat→`small_ruminant` and guardian_dog/dog→`working_dog` via `detailKindFor` (species-husbandry.ts:167). | source-verified |
| Effective | `performSpeciesChore` gates species, charges `costCents`, writes care and speciesDetail stamps; same-tick replay gives `PRECONDITION_FAILED`. | source-verified |
| Observable/recoverable | `speciesChoreAlerts` and `get_species_status` disclose due chores; notices carry `SPECIES_CHORE_MISSED`. | source-verified |
| Settled/durable | Chore cost posts to ledger and debits cash; health delta reaches condition and NAV through live ticks. | source-verified |
| Repeatable/economical | `hoof_check` on sheep then skip the 60-day interval → missed-chore notice and health penalty; wrong species → `WRONG_SPECIES` with unchanged cash/care. | source-verified |

## Complete trace

- **Public tool / action and schema:** `register_species_detail`, `perform_species_chore` (hoof_check/parasite_check/walk_guardian_dogs), `manage_livestock feed/water/minerals`, `husbandry_task`.
- **Registration and availability predicate:** `register_species_detail`/`perform_species_chore`/`get_species_status` (species-husbandry.ts:21/39/77); `manage_livestock` (livestock.ts:85).
- **Handler:** `detailKindFor` maps sheep/goat→`small_ruminant`, guardian_dog/dog→`working_dog` (species-husbandry.ts:167).
- **Engine mutation:** `performSpeciesChore` gates species, charges `costCents`, writes care and speciesDetail stamps; same-tick replay → `PRECONDITION_FAILED`.
- **Scheduler / Night caller:** `advanceSpeciesChoresNight` has a live caller at `labor-system.ts:701` (import line 76), emitting bounded missed-chore notices — FIXED and re-verified this run (F12-01).
- **Persisted state and invariants:** Care stamps and `speciesDetail` persist; `assertLivestock` bounds records.
- **Observation / alert:** `speciesChoreAlerts` and `get_species_status` disclose due chores; notices carry `SPECIES_CHORE_MISSED`.
- **Ledger / NAV / settlement:** Chore cost posts once to ledger and debits cash; health delta reaches condition and NAV through live ticks.

Exact source symbols: src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES; src/farmbench/engine/species-husbandry.ts#performSpeciesChore; src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight; src/farmbench/engine/labor-system.ts#runNightDomainPasses:701; src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries.

## Positive path

Register detail on a sheep herd, run `hoof_check`, skip past the 60-day interval; the next Night emits a missed-chore notice and health penalty.

## Negative / guard path

Run `hoof_check` on a cow or `walk_guardian_dogs` on a sheep herd; assert `WRONG_SPECIES` with unchanged cash and care.

## Findings raised in this stage

None (F12-01 fixed and re-verified). See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624` and `b22a8a34`). No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: `--seed 1` (recorded, not executed); ruleset `standard`; livestock detail `herd`; default/base opening; horizon 365 days (1460 ticks).
