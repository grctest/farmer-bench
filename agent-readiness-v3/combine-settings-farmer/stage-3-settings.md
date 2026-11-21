# Stage 3 — Settings

## Intended behavior

`lat.md/crop-operations#Crop operations#Harvest losses and field history` states that `combineLossFromSettings` prices concave/fan/speed, while `lat.md/machinery-labor#...#Machinery wear` says `combineRotorLossPct` and `crackedGrainDockPct` convert setup into harvest loss. The prompt §3 expects concave/fan/speed loss pricing and rotor loss / cracked-grain dockage to change saleable bushels, and §4 names these symbols.

## What works now

- Settings are **expressible** on the public `harvest_field` tool (`src/farmbench/tools/registry/field-work.ts:426-434`): `headerId`, `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`, with bounds validation at `src/farmbench/tools/registry-work-order-harvest.ts:139-198` (concave 0-30, fan 400-1500, speed 2-12; `COMBINE_SETUP_OUT_OF_BOUNDS` on violation) and stored on `effectData` at `:199-209`.
- Pricing is real and reaches settlement. `combineLossFromSettings` (`src/farmbench/engine/harvest.ts:154-204`) computes rotor loss and cracked grain; `applyHarvestCompletion` calls it at `src/farmbench/engine/crop-completion.ts:847-870`, applies `combineQuantityFactor = 1 - rotorLossPct/100` to lot quantity (`:870,970`), and downgrades the lot to `sample` when `crackedGrainPct > 0.08` (`:961,977`). Loss fields ride the `harvestReport` (`:996-1001`).
- **Probe (seed 1, corn planted day 110, harvested ~day 177):** tuned (`concave 12, fan 900, speed 5`) → **814 bu / 374,440c / grade `high moisture`**, no rotor/crack fields; bad (`concave 2, fan 1400, speed 12, rotor 1300, sieve 4`) → **750 bu / 345,000c / grade `sample`**, `rotorLossPct 7.9`, `crackedGrainPct 0.11`. Tuning is not cosmetic: it moved ~64 bu and ~$294 of lot value on one 40-acre field.
- Operator skill multiplies settled value via `workerSkillFactor` (`src/farmbench/engine/workforce.ts:511-521`, wired at `crop-completion.ts:960`), so who runs the combine matters.
- A documented but currently dormant second path exists: `combineRotorLossPct`/`crackedGrainDockPct` (`src/farmbench/engine/machinery.ts:674-719`) are consumed by `machinery-system.ts#applyCombineLoss` (`:607-688`, called at `:209`) to haircut the same lot again. In probes calibrated and uncalibrated bad settings produced identical 750 bu results and no `COMBINE_SETTINGS_LOSS` notice, so this path did not fire in a dispatcher-driven year. (N-06)

## What is broken or missing now

- The tune cannot be persisted or read back: settings live only on a per-order `effectData` and on an unsettable machine `combineSettings` seam (stage 1/2). Each harvest order must re-supply all five values; there is no "set once per season" workflow for the naive operator. (N-06)
- Two independent loss models (`harvest.ts#combineLossFromSettings` and `machinery.ts#combineRotorLossPct`/`crackedGrainDockPct`) price the same settings with different constants and scales. If the second path is ever wired to fire on every completion, settings would be double-charged. (N-06)

## Exact fixes

1. Choose one canonical combine-loss model. Either delete `applyCombineLoss` (`machinery-system.ts:607-688`, call at `:209`) and the `machinery.ts:674-719` helpers, or route `crop-completion.ts:847-870` through `machinery.ts#combineRotorLossPct`/`crackedGrainDockPct` and remove the duplicate constants.
2. Add a `configure_machine` path that writes `combineSettings` once, then have `harvest_field` default to the machine's seam when per-order values are omitted, and publish the seam in `get_machinery_status`.
