# Gate 2 — Immediate and stateful (corn_early)

Verdict: **Pass (source-derived; not re-probed).**

- `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) persists a `cropStand` for `corn_early` (its own `cropId`) through `createCropStand`, debits seed at the variety's rate and folds planting fitness into persisted state.
- Frost/chill and stress mutate the stand's status and cumulative quality product (`evaluateCropKillGates`, `dailyQualityProduct` in `src/farmbench/engine/phenology.ts`).
- Skipping a fungicide leaves `advancePestPressure` (`src/farmbench/engine/agronomy.ts:940`) writing `infectionPressure` on the stand.
- Harvest mints a lot through `harvestToInventory` (`src/farmbench/engine/harvest.ts`) with the corn handling profile via `grainHandlingCropIdFor` (`src/farmbench/engine/drying.ts:421`).

No notice-only effect is counted. Evidence: source-verified.
