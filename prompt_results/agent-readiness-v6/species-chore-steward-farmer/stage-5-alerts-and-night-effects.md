# Stage 5 — Alerts and Night effects (species-chore steward)

**Stage verdict: Partially functional.** `speciesChoreAlerts` and the live Night pass run, but status truncates detail (F2) and missed-chore notices have no named consumer (F4).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Alerts and observation | `speciesChoreAlerts:450`, `buildObservation:2702` | source-verified | pass |
| Live Night caller | `advanceSpeciesChoresNight:535` called `labor-system.ts:701` | source-verified | pass |
| Status returns count only | `speciesHusbandryToolEntries:95` (`due: speciesChoreAlerts(state).length`) | source-verified | F2 (Medium) |
| Missed-chore notice code has no consumer | `SPECIES_CHORE_MISSED` only at `species-husbandry.ts:595`; observe-alerts change unrelated | source-verified | F4 (Low) |

## Complete trace

- **Public tools:** `get_species_status`, `get_observation`, `get_herd_status`.
- **Registration / availability:** `speciesHusbandryToolEntries:17`; `availableToolsForState:715`.
- **Handler → engine:** status derives count; observation derives full alerts.
- **Scheduler / Night caller:** `advanceSpeciesChoresNight:535` via `createLaborSystem`/`runNightDomainPasses` (`labor-system.ts:701`), on owner-only and hired-crew farms.
- **Persisted state / invariants:** litter decay, brooder expiry, missed notices; `assertStateInvariants:115`.
- **Observation / alert:** full alerts via observation; status count-only (F2); no named missed-chore enabling tool (F4).
- **Ledger / NAV:** Night notices may post penalties.
- **Repeatability:** nightly decay cycle.

**F2 (Medium):** replace the count with a bounded projection of `speciesChoreAlerts(state)` (`id`, `choreId`, `message`, `severity`, `enablingTool`), keeping the count. Positive: status names a specific overdue chore and enabling tool. Negative: unregistered eligible herd yields count-only and no enabling tool (current behavior).
**F4 (Low):** project missed chores into `observe-alerts.ts` with `enablingTool:'perform_species_chore'` and a bounded cap. Positive: a missed litter chore surfaces a high-severity alert naming the remedy. Negative: forced miss surfaces only the generic notice (current behavior).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F2, F4 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`.
Changed files: `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/poultry.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/tools/registry/species-husbandry.ts`. Historical stage analysis above is retained; no runtime probe was run.
