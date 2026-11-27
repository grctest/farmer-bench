# Stage 3 — Registration and chores

Stage verdict: **Fully functional by source**.

## Scope

`register_species_detail`, `perform_species_chore` for `hoof_check`/`parasite_check` and `walk_guardian_dogs`, `manage_livestock feed/water/minerals`, `husbandry_task`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `register_species_detail`, `perform_species_chore` for `hoof_check`/`parasite_check` and `walk_guardian_dogs`, `manage_livestock feed/water/minerals`, `husbandry_task`. | source-verified |
| Reachable | `register_species_detail`, `perform_species_chore`, `get_species_status` (species-husbandry.ts:21/39/77); `manage_livestock` (livestock.ts:85). | source-verified |
| Executed | One entry each; sheep/goat→small_ruminant and guardian_dog/dog→working_dog via `detailKindFor` (species-husbandry.ts:167). | source-verified |
| Effective | `performSpeciesChore` gates species, charges `costCents`, writes care and speciesDetail stamps, and rejects a same-tick replay with `PRECONDITION_FAILED`. | source-verified |
| Observable/recoverable | `speciesChoreAlerts` and `get_species_status` disclose due chores; notices carry `SPECIES_CHORE_MISSED`. | source-verified |
| Settled/durable | Chore cost posts to the ledger and debits cash; health delta reaches condition and NAV through live ticks. | source-verified |
| Repeatable/economical | Register detail on a sheep herd, run `hoof_check`, then skip past the 60-day interval; the next night emits a missed-chore notice and health penalty. / Run `hoof_check` on a cow or `walk_guardian_dogs` on a sheep herd; assert `WRONG_SPECIES` with unchanged cash and care. | source-verified |

## Complete trace

- **Public tool / action and schema:** `register_species_detail`, `perform_species_chore` for `hoof_check`/`parasite_check` and `walk_guardian_dogs`, `manage_livestock feed/water/minerals`, `husbandry_task`.
- **Registration and availability predicate:** `register_species_detail`, `perform_species_chore`, `get_species_status` (species-husbandry.ts:21/39/77); `manage_livestock` (livestock.ts:85).
- **Handler:** One entry each; sheep/goat→small_ruminant and guardian_dog/dog→working_dog via `detailKindFor` (species-husbandry.ts:167).
- **Engine mutation:** `performSpeciesChore` gates species, charges `costCents`, writes care and speciesDetail stamps, and rejects a same-tick replay with `PRECONDITION_FAILED`.
- **Scheduler / Night caller:** Night pass `advanceSpeciesChoresNight` now has a live caller at `labor-system.ts:701`, emitting bounded missed-chore notices.
- **Persisted state and invariants:** Care stamps and `speciesDetail` persist; `assertLivestock` bounds records.
- **Observation / alert:** `speciesChoreAlerts` and `get_species_status` disclose due chores; notices carry `SPECIES_CHORE_MISSED`.
- **Ledger / NAV / settlement:** Chore cost posts to the ledger and debits cash; health delta reaches condition and NAV through live ticks.

Exact source symbols: src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES; src/farmbench/engine/species-husbandry.ts#performSpeciesChore; src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight; src/farmbench/engine/labor-system.ts#runNightDomainPasses; src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries.

## Positive path

Register detail on a sheep herd, run `hoof_check`, then skip past the 60-day interval; the next night emits a missed-chore notice and health penalty.

## Negative / guard path

Run `hoof_check` on a cow or `walk_guardian_dogs` on a sheep herd; assert `WRONG_SPECIES` with unchanged cash and care.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
