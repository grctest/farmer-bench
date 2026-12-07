# Stage 6 - Predation interplay

Goal: trace the separate `manage_predation` opt-in and `advancePredationNight`;
verify guardian walks change risk only through persisted state, and that a
chore does not implicitly service predation controls.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Predation tool entries registered separately (`src/farmbench/tools/registry/predation.ts`) |
| Reachable | Partial | Dog must first be opted into predation then walked then assigned (`predation.ts:304-345`) |
| Executed | Pass | `registerPredation`, `assignGuardian`, `installPredatorControl`, `advancePredationNight` |
| Effective | Pass | `predationRisk` consumes `assignedGuardianReduction` (`predation.ts:410-417`) |
| Observable/recoverable | Partial | Yard-siting alert names repair/water and assignment but not the predation opt-in (`species-husbandry.ts:722-731`) |
| Settled/durable | Pass | Walk stamp lives in `predation` and is cleared on kill (`predation.ts:752-759`) |
| Repeatable/economical | Partial | Walk freshness decays over 30 days (`species-husbandry.ts:602`) |

## Trace

- `registerPredation` creates the seam (`predation.ts:233-262`).
- `performSpeciesChore(walk_guardian_dogs)` writes
  `predation.guardianWalkYearIndex/Day` only if the dog already has a
  `predation` seam (`species-husbandry.ts:465-481`).
- `assignGuardian` requires a live, healthy dog with
  `guardianWalkReduction(dog, clock) > 0` (`predation.ts:321-329`).
- `guardianWalkReduction` reads the `predation` stamp, head, health and yard
  siting (`species-husbandry.ts:590-634`).
- `predationRisk` filters legacy `guardian_dog` controls and adds
  `assignedGuardianReduction` (`predation.ts:400-417`).
- `advancePredationNight` draws the kill and clears the walk stamp on a kill
  (`predation.ts:666-824`).

## Re-check of the carried F1

The prior finding said the walk writes a `guardian_dog` control that
`predationRisk` filters out. In current source `performSpeciesChore` writes no
control at all; it writes the walk stamp. `predationRisk` filters only legacy
controls (`predation.ts:400-405`). The walk is consumed by
`assignedGuardianReduction` after `assignGuardian`, which is the documented
design. So the described writer no longer exists and the item is **not
re-reported as open**; the residual usability gap is recorded as S6-1 below.

## Findings

- S6-1 (Medium) Hidden prerequisite: a guardian dog that has not been opted
  into predation can be walked forever but `guardianWalkReduction` returns 0,
  so `assignGuardian` always returns `GUARDIAN_WALK_STALE`
  (`predation.ts:327-329`). The yard-siting alert does not name
  `manage_predation action=register` (`species-husbandry.ts:722-731`).
