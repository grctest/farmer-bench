# Stage 7 — Daily chores (guardian dog, rerun3)

Verified current: `walk_guardian_dogs` is a real paid chore (`SPECIES_CHORES`, 800¢/7 days) that stamps persisted `guardianWalkDay`, which `guardianWalkReduction` consumes; it is not a `CARE_TASK_SPECS` id. Verdict: mostly functional (GD-02).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Chore definition | `species-husbandry.ts#SPECIES_CHORES.walk_guardian_dogs` (800¢, 7 d, +1 health) | source-verified | pass |
| Exposure | `tools/registry/species-husbandry.ts#perform_species_chore` | source-verified | pass |
| Persisted stamp → risk | `guardianWalkReduction` reads `guardianWalkYearIndex/Day` | source-verified | pass |
| Not a care task | `care.ts#CARE_TASK_SPECS` has no such id | source-verified | GD-02 |

## Full trace

- **Tool/action:** `perform_species_chore choreId=walk_guardian_dogs`.
- **Handler:** charges labour once, stamps walk, refreshes legacy control (GD-05).
- **Night:** reduction decays with freshness (30-day window, 40% health floor).
- **Recovery:** blocked/skipped chore leaves prior stamp intact; no paid no-op.

## Findings / now-fixed

- GD-02 (Medium): doc citation drift; do not add a duplicate care task.
- GD-05 (Low): redundant legacy control refresh (see stage 12).

## Renewal (current source, 2026-11-30)

**Stage 7 — Daily chores (guardian dog, rerun3)** is **mostly functional** against current source. Live symbols for this path include `buyLivestock`, `assignGuardian`, `assignedGuardianReduction`, `guardianWalkReduction`, `predationRisk`, `species-husbandry.ts#SPECIES_CHORES`, `perform_species_chore`, `herdWelfare`, `livestockSaleGate`, `assertStateInvariants`. Mostly functional: GD-02 is a species-chore doc citation, not a care task. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
