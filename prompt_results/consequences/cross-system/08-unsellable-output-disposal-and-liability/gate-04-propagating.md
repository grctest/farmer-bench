# Gate 4 - Propagating

**Verdict: PASS**

- Evidence class: source-verified.
- Refusal reaches sibling lots and alternate outlets: `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` is called by donation/neighbour (`src/farmbench/engine/community.ts`), insurance (`src/farmbench/tools/registry/insurance.ts`), dairy (`src/farmbench/engine/dairy-operations.ts#milkOutletBlock`) and drought outlets (`src/farmbench/engine/water-rights.ts`).
- Spills reach soil/water and neighbours: `#advanceWasteNightTick` posts liability and a neighbour-complaint notice.
- Dead stock reaches predation and disease via `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` and disposal method scaling (committed-artifact).
- Donation intake is a persisted seam: `src/farmbench/engine/state/community-state.ts#FoodBankIntakeState`, validated by `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake`.
- Insurance markers are persisted and once-keyed (`src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey`).
