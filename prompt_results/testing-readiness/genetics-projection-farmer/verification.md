# Verification: genetics-projection farmer

## Fixed setup

Seed 42, current ruleset (`realism_v1`), "standard diversified farm", 365 days. **Runtime: not re-probed.** No model provider, dispatcher probe or `lat` CLI was run.

## What was verified

- `projectHerdStructure` has no caller other than `replacementPressureView` (`livestock-genetics.ts:390`, `694`).
- `survivorsAfterDays` is used only by `cohortSurvivorProjection` (`calibrated-livestock.ts:163-192`), which is re-exported (`livestock.ts:4-9`) with no live caller.
- `selectMatings` feeds only the read-only genetics status (`registry-livestock-depth.ts:977-1003`).
- The canonical head-count mutation is `advanceHerdForTick` (`livestock-tick.ts:729`) called from `updateLivestock` (`livestock.ts:556`) inside the ticked livestock system; `runTick` validates invariants after every system (`tick.ts:87-120`).
- `selectMatings` inbreeding resolution order (`livestock-genetics.ts:322-326`).

## What was not verified

- No runtime run was executed to compare projected versus settled head; the claim that projections cannot enter state rests on the absence of any write path from these helpers.
- Exact mating recommendations for a specific candidate set are not computed; the finding is about resolution order, provable from source.

## Queries used

- `grep "projectHerdStructure|selectMatings|survivorsAfterDays" src/farmbench`.
- `grep "cohortSurvivorProjection" src/farmbench`.
- `grep "advanceHerdForTick|runTick" src/farmbench/engine`.
- `grep "interface BreedingCandidate|inbreedingPct" src/farmbench/engine/livestock-genetics.ts`.

## Evidence summary

| Claim | Class |
|---|---|
| Projections are pure and uncalled by the tick | source-verified |
| Mating selection is advisory only | source-verified |
| Canonical tick is the head-count authority | source-verified |
| Pair inbreeding callback is short-circuited | source-verified |
