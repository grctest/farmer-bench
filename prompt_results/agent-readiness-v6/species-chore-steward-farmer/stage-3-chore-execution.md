# Stage 3 — Chore execution (species-chore steward)

**Stage verdict: Partially functional.** All six chores execute with M/A/E phase locks, species compatibility, cash checks and direct labour/cash postings, but the repeat interval is advisory (F6).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Six chores and aliases `choreId`/`chore` | `SPECIES_CHORES:100`, `performSpeciesChore:177`; `speciesHusbandryToolEntries:17` | source-verified | pass |
| M/A/E phase locks, species/cash checks | `performSpeciesChore:177-230` | source-verified | pass |
| Direct labour/cash postings (capacity bypass) | handler direct-charge path | source-verified | pass |
| Same-tick guard only; interval advisory | `performSpeciesChore:197-203`; interval used in `speciesChoreAlerts:497-499` | source-verified | F6 (Low) |

## Complete trace

- **Public tools / exact schema:** `perform_species_chore` with `herdId`, `choreId`/`chore` (`check_brooder`, `manage_litter`, `collect_eggs`, `hoof_check`, `parasite_check`, `walk_guardian_dogs`).
- **Registration / availability predicate:** `speciesHusbandryToolEntries:17`, phase `M/A/E`; `availableToolsForState:715`.
- **Handler → engine:** `performSpeciesChore:177` → labour/cash posting and state patch; same-tick guard `:197-203`.
- **Scheduler / Night caller:** `advanceSpeciesChoresNight:535`.
- **Persisted state / invariants:** chore stamps, litter/egg state; `assertStateInvariants:115`.
- **Observation / alert:** due-work alerts; early calls only surface via notices (F6).
- **Ledger / NAV:** direct labour/cash posting.
- **Repeatability:** same-day repeat safely returns `PRECONDITION_FAILED`.

**F6 (Low):** if interval discipline should be enforceable, add an ordinal check against `lastChoreOrdinal` returning `PRECONDITION_FAILED` with `dueDay`; otherwise document advisory semantics. Positive: repeating `manage_litter` before the interval returns a specific early-call code. Negative: repeat within the same tick still returns `PRECONDITION_FAILED` (existing guard).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F6 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`.
Changed files: `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/poultry.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/tools/registry/species-husbandry.ts`. Historical stage analysis above is retained; no runtime probe was run.
