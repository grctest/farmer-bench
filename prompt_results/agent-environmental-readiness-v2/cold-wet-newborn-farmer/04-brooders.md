# Stage 4 — Brooders

Does `assessBrooder` measure protection coverage, and does placement actually reduce losses?

## What works

- `assessBrooder` (`src/farmbench/engine/livestock-ration.ts:662-690`) compares brooder temperature against an age-eased target (33 °C week one, -3 °C/week, floor 24 °C) with cold/hot bands and returns `mortalityRate`, `healthPenalty` and a note.
- The husbandry pass calls it for broiler/layer herds that are newborn or have a brooder seam (`src/farmbench/engine/livestock-husbandry.ts:452-470`) and applies health, mortality and head loss.
- `brooderTempC` is a persisted, invariant-checked herd field (`state/herd-state.ts:79`; `state/invariants-foundation.ts:265-267`).

## What is broken or missing

- **Loss is applied to the whole herd.** `headLost += Math.ceil(herd.head * brooder.mortalityRate)` (`livestock-husbandry.ts:467`) multiplies by total herd head, not the chick/brooder cohort. A mature flock with a small young cohort can lose adults to a brooder fault. The creep path correctly uses `pigletHead` (`:476-479`); the brooder path does not.
- **Fabricated brooder temperature.** When `brooderTempC` is unset, the code uses ambient `tMaxC` minus a drift (`:458-462`) as if it were the brooder microclimate. That conflates outdoor heat with a brooder reading: it can flag a cold brooder on a cold day with no brooder at all, and can hide an overheated brooder on a hot day.
- No coverage number (head protected / head at risk) is returned; the assessment is pass/fail on a single temperature.

## Evidence

- `src/farmbench/engine/livestock-ration.ts:662`
- `src/farmbench/engine/livestock-husbandry.ts:452-483`
- `src/farmbench/engine/state/herd-state.ts:79`
