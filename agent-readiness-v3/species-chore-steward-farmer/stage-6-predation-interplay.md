# Stage 6 — Predation interplay

## Intended behavior

The chore-steward persona expects guardian-dog walks to matter to predation, alongside the priced predator-control seam. `[[livestock-systems#Predation and barn hygiene]]` describes `[[src/farmbench/engine/predation.ts#registerPredation]]`, `predationRisk`, `advancePredationNight` and `installPredatorControl`, and `[[livestock-systems#Species-specific husbandry]]` lists `walk_guardian_dogs` as a paid chore "with health effects". `[[tool-catalog#Field and animals]]` exposes `manage_predation`.

## What works now

- The predation seam is fully reachable through `manage_predation`. Seed-1 probe: `action=register` on `H-001` returned `OK`; `action=install, controlId=night_penning` installed `PRED-CTRL-H-001-0` for 8,000 cents; `controlId=trap` without `permit` returned `PERMIT_REQUIRED` as designed (`src/farmbench/engine/predation.ts:251-300`).
- Controls genuinely reduce risk. Direct `[[src/farmbench/engine/predation.ts#predationRisk]]` probe on seed 1: baseline 0.00391; after installing a `guardian_dog` control, 0.00176 (~55% reduction via control efficacy × condition × age decay, `src/farmbench/engine/predation.ts:192-249`).
- Night settlement is real: `[[src/farmbench/engine/predation.ts#advancePredationNight]]` is called from `[[src/farmbench/engine/labor-system.ts#runNightDomainPasses]]` (`src/farmbench/engine/labor-system.ts:549`). It decays bedding (`-1.5/day`, floored at 40), drifts pests upward, rolls seeded kill/injury events, decrements `head`, writes the death movement ledger and emits `PREDATION_EVENT` notices (`src/farmbench/engine/predation.ts:362-473`). The probe observed bedding 90 → 88.5 after one Night.
- Barn hygiene is functional: `checkBarnHygiene` charges 1,200c + bedding + care-task costs, stamps `bedding` and `clean` care ledgers, resets bedding to 95 and redraws pest count (`src/farmbench/engine/predation.ts:320-356`).
- Guardian-dog herds are reachable for the walk chore (stage 2), and `walk_guardian_dogs` charges 800c, stamps `lastGuardianWalk*`, and applies +1 health (`src/farmbench/engine/species-husbandry.ts:145-148,160`).

## What is broken or missing now

- **The walk chore does not affect predation at all (SC-03).** `predationRisk` reduction reads only `herd.predation.controls` and `disposalMethod` (`src/farmbench/engine/predation.ts:239-248`); `walk_guardian_dogs` writes only `speciesDetail.lastGuardianWalkDay`. A direct probe confirmed risk is unchanged after a guardian-dog walk (and the walk cannot even be performed on a non-dog herd: `WRONG_SPECIES`).
- **Two unrelated paid paths to "guardian dog".** The persona must both install the 60,000c `guardian_dog` predator control and run 800c walks to get any predation benefit; there is no shared state between them. `[[src/farmbench/engine/predation.ts#PREDATOR_CONTROLS]]` (`src/farmbench/engine/predation.ts:76-81`) efficacy decays with age and condition, but walks do not refresh it.
- **Litter hygiene and barn hygiene are different seams.** `manage_litter` improves `speciesDetail.litterConditionPct`, while kill/injury disease-introduction risk uses `predation.beddingConditionPct` via `[[src/farmbench/engine/predation.ts#predationIntroductionMultiplier]]` (`src/farmbench/engine/predation.ts:475-487`). Keeping poultry litter perfect does nothing for the predation/bedding disease multiplier.
- **Control condition never degrades in practice.** `controlEfficacy` reads `control.conditionPct` (`src/farmbench/engine/predation.ts:192-205`), but no nightly pass reduces it; only calendar age (`age/730`) erodes efficacy. A walk rounded cannot maintain a control.

## Fixes

1. Couple walks to predation: in `[[src/farmbench/engine/predation.ts#predationRisk]]` (or `controlEfficacy`), give a `guardian_dog` control a freshness bonus when `speciesDetail.lastGuardianWalkDay` is within `SPECIES_CHORES.walk_guardian_dogs.intervalDays`, and let a missed walk reduce efficacy. This makes the 800c chore a real predator-control input.
2. Either map `manage_litter` onto `predation.beddingConditionPct` for herds with both seams, or rename the two fields in docs so it is explicit that they are independent.
3. Add a nightly `conditionPct` decay for installed controls with a maintenance action (potentially the walk chore) so predator control is an ongoing job rather than a one-off purchase.
4. Label the `manage_predation` status output with the current effective risk reduction so the agent can verify that walks/controls are working.
