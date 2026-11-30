# Stage 6 — Predation interplay (species-chore steward)

**Stage verdict: Partially functional.** Predation is a separate opt-in Night seam, but the guardian-dog walk's own-herd control refresh has no risk consumer (F1, High).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Separate `manage_predation` opt-in and Night pass | `predationToolEntries:23`, `registerPredation:229`, `advancePredationNight:595`, `predationAlerts:740` | source-verified | pass |
| Walk refreshes `guardian_dog` control to 100% | `performSpeciesChore:287-308` (`conditionPct:100`) | source-verified | pass |
| `predationRisk` filters `guardian_dog` controls — dead own-herd refresh | `predation.ts#predationRisk:364-410` (filter `:396-400`); only `assignedGuardianReduction:268` consumes the walk | source-verified | F1 (High) |

## Complete trace

- **Public tools:** `perform_species_chore chore=walk_guardian_dogs`, `manage_predation action=register|install|status`, `assign_guardian`.
- **Registration / availability predicate:** `speciesHusbandryToolEntries:17`, `predationToolEntries:23`; `availableToolsForState:715`.
- **Handler → engine:** walk writes control condition 100 (`:304-308`); `assignGuardian:300` links a bought dog; `guardianWalkReduction:387` feeds `assignedGuardianReduction:268`.
- **Scheduler / Night caller:** `advancePredationNight:595` in `runNightDomainPasses`.
- **Persisted state / invariants:** guardian assignment/control; `assertPredationState`.
- **Observation / alert:** `predationRiskView:440` publishes `guardianWalkEfficacyPct`.
- **Ledger / NAV:** no fee at walk beyond chore cost.
- **Repeatability:** repeated walks refresh stamp.

**F1 (High):** stop filtering `guardian_dog` controls in `predationRisk` once efficacy derives from `guardianWalkReduction`, or delete the dead control-condition refresh in `performSpeciesChore` and point the comment at `assignGuardian`/`assignedGuardianReduction`. Positive: walking an assigned healthy dog raises `assignedGuardianReduction` and lowers nightly kill probability. Negative: an installed `guardian_dog` control on the dog's own herd, walked, leaves its own-herd `predationRisk` unchanged (documents the dead branch).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`.
Changed files: `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/poultry.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/tools/registry/species-husbandry.ts`. Historical stage analysis above is retained; no runtime probe was run.
