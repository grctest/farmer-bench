# Stage 1 — Orientation (species-chore steward)

**Stage verdict: Fully functional.** Eligible species, registration state, due chores, intervals, costs and health effects are visible; guardian-dog herds are reachable through public acquisition/assignment.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Species status / chore alerts | `speciesHusbandryToolEntries:17`, `speciesChoreAlerts:450` | source-verified | pass |
| Chore price list, intervals, health deltas | `SPECIES_CHORES:100` | source-verified | pass |
| Welfare / herd / observation | `get_herd_status`, `get_welfare_report`, `buildObservation:2702` | source-verified | pass |
| Guardian-dog reachability | `buyLivestock`, `assignGuardian:300` | source-verified | pass |

## Complete trace

- **Public tools:** `get_species_status`, `get_herd_status`, `get_welfare_report`, `get_observation`.
- **Registration / availability:** `speciesHusbandryToolEntries:17`, `foundationToolEntries:1021`; `availableToolsForState:715`.
- **Handler → engine:** read handlers; `speciesChoreAlerts:450`.
- **Scheduler / Night caller:** `advanceSpeciesChoresNight:535` (caller `labor-system.ts:701`).
- **Persisted state / invariants:** species detail seam; `assertStateInvariants:115`.
- **Observation / alert:** due chores in observation; status truncates to count (F2).
- **Ledger / NAV:** read-only.
- **Repeatability:** safe.

No open finding at this stage (F2 tracked at stage 5).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F2 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`.
Changed files: `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/poultry.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/tools/registry/species-husbandry.ts`. Historical stage analysis above is retained; no runtime probe was run.
