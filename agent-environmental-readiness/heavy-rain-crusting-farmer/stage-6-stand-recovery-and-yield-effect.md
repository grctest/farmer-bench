# Stage 6 — Stand recovery and yield effect

Final population must feed yield factors, and a crust penalty must be real, reconciled, and settled at harvest. Harvest accounting itself is substantial and settled, but because no crust loss is ever applied to the stand, there is nothing to reconcile: a crusted and an uncrusted field with the same seeding rate produce the same biological yield.

## What works

- `yieldPotential` (`src/farmbench/engine/yield.ts#yieldPotential:14-21`) multiplies catalog max yield by soil class, `plantingFitness`, `seedQuality`, and `populationFactor`, and that potential is stored on the stand at planting (`crop-completion.ts:629-644`). [[lat.md/crops#Yield and harvest]]
- Harvest settlement really uses that potential: `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` at `crop-completion.ts:786-789`, then harvest moisture/shatter losses (`harvestedYield(...)` at `:814-818`), nutrient export (`settleCropNutrientsAtHarvest` at `:819-824`), and graded lot creation. The docs' reconciliation rule — "biological yield from `yieldPotentialPerAcre × cumulativeQuality` instead of the incremental per-night accumulator" — is implemented. [[lat.md/crops#Yield and harvest]]
- Daily quality stress channels are accumulated by `createAgronomySystem` and clamped into the `[0,1]` `physicalQuality` channel (`agronomy.ts:1000-1022`), so water, heat, pest, hail and flood effects do reach harvest.
- Replanting replaces the stand wholesale (`createCropStand` at `crop-completion.ts:633-664`), so a replanted field genuinely gets a new potential and a new quality history rather than carrying a patched stand. [[lat.md/crop-operations#Harvest losses and field history]]

## What is broken or missing for an AI agent

- **No crust channel exists in the quality fold (F-01/F-08).** `crustingStandFactor` and `crustingEmergenceLossFraction` are never applied, so `cumulativeQuality` (the single multiplier at `crop-completion.ts:788`) contains no emergence/stand-loss debit and `yieldPotentialPerAcre` contains no post-planting population reduction. A heavy-rain day cannot lower harvested yield through either route.
- **`populationFactor` is frozen at the seeding rate (F-02/F-08).** It is fixed at `min(1, seedUnits / (seedRate.quantity * acres))` (`crop-completion.ts:463-469`) and written once into `createCropStand` (`:640`). Nothing in the nightly agronomy pass updates it, so final stand population at harvest equals seeded population regardless of crusting. `populationYieldFactor` is consumed only at planting (`crop-interventions.ts:61-64`, `crop-zones.ts:397-407`). [[lat.md/engine-support#Effects and commands]]
- **The legacy crust helper is unreachable/duplicate.** `crustingStandFactor(rainMmSincePlanting, daysToEmergence)` (`timing-curves.ts:192-204`, floor 0.7) has no caller anywhere in `src/` or `tests/`, while the calibrated `crustingEmergenceLossFraction` is tested only in isolation. Two competing curves exist and neither is live.
- **No reconciliation record.** There is no `crustLossPct`, `emergenceLossPct`, or target-vs-actual stand comparison persisted on the stand or emitted in harvest result data, so neither the agent nor validity evidence can audit whether a crust penalty was applied. [[lat.md/validity-evidence#Baselines]]

## How to fix

- Apply the calibrated loss at emergence (Stage 3): write `emergedPlantsPerAcre` and a derived `populationFactor = emerged / target` onto the stand, so the existing `yieldPotential` multiplication at `yield.ts:14-21` prices it with no new settlement path.
- Alternatively add a bounded `crustEmergenceFactor` to the daily `physicalQuality` product in `agronomy.ts:1000-1022`, clamped like the other channels, and retire `crustingStandFactor` to avoid two live curves.
- Persist `crustLossPct` / `emergenceLossPct` on the stand and echo them in harvest result data and `buildObservation`, giving an auditable reconciliation from rain event → stand → yield → lot.
- Add a property test: for the same seeding rate and weather except one >25 mm/48 h post-planting rain event, the crusted field's `harvestedYieldPerAcre` must be lower by roughly the calibrated 20–35% emergence-loss band.

## Evidence

Source-verified: `yield.ts:1-21`; `crop-completion.ts:463-469,629-644,786-824`; `agronomy.ts:1000-1022`; `crop-interventions.ts:61-64`; `crop-zones.ts:397-407`; `timing-curves.ts:192-204,358-385`; `tests/unit/engine/calibrated-agronomy.test.ts:67-75`. Runtime probe unavailable (environment EIO), see folder README.
