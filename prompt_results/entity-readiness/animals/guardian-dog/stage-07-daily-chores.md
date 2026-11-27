# Stage 7 — Daily chores (`walk_guardian_dogs`)

**Verdict: Mostly functional.** The chore exists, binds labour and stamps the predation seam; it lives in `SPECIES_CHORES`, not `CARE_TASK_SPECS`. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `walk_guardian_dogs` spec: cost 800¢, 7-day interval, health +1 | `src/farmbench/engine/species-husbandry.ts:136-142` | source-verified |
| Chore exposed via `perform_species_chore` | `src/farmbench/tools/registry/species-husbandry.ts:44` | source-verified |
| Not in `CARE_TASK_SPECS` | `src/farmbench/engine/care.ts:19-35`, `:54-135` (absence) | source-verified |
| Dead dog cannot be walked (`PRECONDITION_FAILED`) | `species-husbandry.ts:287-296` | source-verified |
| Walk stamp refreshes guardian efficacy | `species-husbandry.ts:297-329`; `guardianWalkReduction` `:387` | source-verified |
| Wage posted once | `species-husbandry.ts:347-363` | source-verified |

## Full trace

- **Public tool / exact schema.** `perform_species_chore` with `choreId:'walk_guardian_dogs'`; no caller-forged efficacy.
- **Handler / engine mutation.** Stamps `lastGuardianWalkYearIndex/Day` on `speciesDetail` and `guardianWalkYearIndex/Day` on the predation seam, adds health delta, posts 800¢ `labor`/`cash` once.
- **Night caller.** `predationRisk` reads `guardianWalkReduction` from the same stamp.
- **State + invariants.** Stamps persist; unworked dog decays to 0 over 30 days (`GUARDIAN_WALK_FRESH_DAYS=30`).
- **Observation / alert.** `speciesChoreAlerts` names `walk_guardian_dogs` when stale.
- **Ledger / NAV.** Wage charged once; no cash minted from walking.
- **Exact source symbols.** `SPECIES_CHORES` `species-husbandry.ts:100`; `performSpeciesChore` `tools/registry/species-husbandry.ts:44`; `guardianWalkReduction` `species-husbandry.ts:387`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- GD-02: prompt's `CARE_TASK_SPECS` claim is stale; correct authority is `SPECIES_CHORES`.
- GD-05 (Low): the walk handler also refreshes a legacy `guardian_dog` *control* in `herd.predation.controls` (`species-husbandry.ts:302-311`), but `predationRisk` filters that control out (`predation.ts:399-401`), so the refresh is redundant for risk; the live effect is the walk stamp via `guardianHerdIds`.
- Blocked chore is recoverable (no charge on `PRECONDITION_FAILED`). Pass.
