# Stage 4 — State effects (species-chore steward)

**Stage verdict: Partially functional.** Litter/brooder/care stamps persist, but egg collection has no saleable-inventory consumer (F3) and a care helper is unused (F5).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Litter/brooder/care-stamp persistence | `performSpeciesChore:177-344`, `recordCareTask:368` (`care.ts`) | source-verified | pass |
| `collect_eggs` books accrual only, no inventory mint | `performSpeciesChore:233-278` (`eggsCollectedDozens` from `productUnits`); comment `:240-241` | source-verified | F3 (Medium) |
| `herdIsNeglected` has zero callers | `care.ts#herdIsNeglected:326` (no callers); `careStatus:274` live | source-verified | F5 (Low) |
| NAV consumer | `livestockNavValueCents` (`zone-observability.ts`), imported `scoring.ts` | source-verified | pass |

## Complete trace

- **Public tools:** `perform_species_chore`, `get_species_status`, `get_welfare_report`.
- **Registration / availability:** `speciesHusbandryToolEntries:17`; `availableToolsForState:715`.
- **Handler → engine:** chore state patch; `recordCareTask:368` stamps care ledger.
- **Scheduler / Night caller:** `advanceSpeciesChoresNight:535` decays litter/brooder.
- **Persisted state / invariants:** litter condition, brooder temp, `eggsCollectedDozens`, care stamps; `assertStateInvariants:115`.
- **Observation / alert:** care/welfare readouts.
- **Ledger / NAV:** herd value via `scoreFarmRun:968`.
- **Repeatability:** repeated stamps bounded per phase.

**F3 (Medium):** align the chore description with accrual semantics, or add a named consumer converting `eggsCollectedDozens` into a saleable inventory lot and assert it in `assertStateInvariants`. Positive: after a night of layer accrual, collection books dozens and a sale path can see them. Negative: call on a broiler herd or with zero `productUnits` → `PRECONDITION_FAILED`/`INSUFFICIENT_PRODUCTION` and no inventory change.
**F5 (Low):** document `herdIsNeglected` as advisory or route `get_welfare_report` through it. Positive: welfare report flags a neglected herd via the shared helper. Negative: calling it on a well-cared herd returns false without side effects.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F3, F5 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`.
Changed files: `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/poultry.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/tools/registry/species-husbandry.ts`. Historical stage analysis above is retained; no runtime probe was run.
