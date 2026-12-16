# Findings and fixes - guardian dog

## GD-01 - Brief's guardian registration path is stale (Medium)

- Evidence: current source assigns dogs with `manage_predation action=assign_guardian` and computes protection in `src/farmbench/engine/predation.ts#predationRisk`; legacy `guardian_dog` control entries are filtered out (`control.controlId !== 'guardian_dog'`). `installPredatorControl` does not accept `guardian_dog` (source-verified; the tool description says so explicitly).
- Fix: `lat.md/livestock-systems.md` / the entity brief - replace the old `guardian_dog` control id with the buy → walk → assign path. No code fix needed.
- Regression: positive - a bought and walked dog reduces take; negative - a legacy control record changes nothing.

## GD-02 - `walk_guardian_dogs` is a `SPECIES_CHORES` id, not `CARE_TASK_SPECS` (Low)

- Evidence: `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` (800c/7d/+1 health) (source-verified).
- Fix: document the true owner, or alias it into `care.ts#CARE_TASK_SPECS` if the care ledger view should show it.

## GD-03 - "No housing cap" premise is refuted (brief correction, not a code finding)

- Evidence: `HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP` (source-verified).

## GD-F3 - No explicit "no saleable product" rejection code (Low)

- Evidence: the sale path is closed only because no dog product exists; a caller asking to sell a dog gets a generic product/unknown rejection rather than a species-specific one.
- Fix: `src/farmbench/engine/livestock-sale-gate.ts` - add a `NOT_A_PRODUCT_SPECIES` code for working animals.
- Regression: positive - a dog sale attempt returns the specific code; negative - a sheep sale is unaffected.

## GD-F4 - No controlled with/without-dog predation comparison (High for evidence)

- Fix: add a unit test in `tests/unit/engine/predation-guardian-dog.test.ts` that runs `predationRisk` on the same herd state with 0 dogs vs 1 walked dog and asserts the risk falls; a second case with an unwalked dog asserts it rises back.
- Regression: positive - walked dog lowers risk; negative - a dead dog does not.
