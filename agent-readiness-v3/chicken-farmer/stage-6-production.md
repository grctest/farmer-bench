# Stage 6 — Production

## Intended behavior

`lat.md/livestock#Poultry lifecycle and hatchery`: `advanceLayerProgramNight` moves pullets to lay and applies photoperiod and molt effects to egg output; `placeChicks` starts the rearing clock. `INCUBATION_DAYS = 21`, `PULLET_REARING_DAYS = 126`, `BROILER_GROWOUT_DAYS = 63`, `MOLT_RECOVERY_DAYS = 45` are published in `src/farmbench/engine/poultry.ts:20-24`.

## What works now

- **The stored-pool decay bug is fixed (CF-9).** `advanceLayerProgramNight` (`src/farmbench/engine/poultry.ts:389-442`) no longer multiplies `productUnits`; it only handles rearing→laying transition at 126 days (`:403-417`) and molt recovery at 45 days (`:420-435`). The photoperiod/molt multiplier is applied to **daily accrual** by `layerProductionFactor` (`:375-386`) via `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:722-725`, `:824-833`).
- **The rearing-pullet lay bug is fixed (CF-10).** `layerProductionFactor` returns `layingHead: 0` when no batch is in `laying`; the tick multiplies per-head output by `layingHead / head`. Seed-1 probe: batch hatched day 23, placed day 25, `productUnits` stayed 0 through day 150, reached `laying` on day 152, then 98 eggs on day 153 and 1,273 by day 165.
- **Photoperiod and shell quality work.** `layerLayMultiplier` (`poultry.ts:362-372`) maps 14 h / 96 % shell to ~0.96; the seed-1 cycle probe set `photoperiodHours: 14` at lay and observed the expected daily increment. `poultryAlerts` surfaces low-light and low-shell states (`poultry.ts:491-506`).
- **Molt is a real persistency reset.** `startForcedMolt` (`poultry.ts:325-359`) charges 2,500¢, drops shell quality by 6 points (floor 60) and sets `moltDay`; `layerProductionFactor` returns multiplier 0.15 while molt is active; recovery after 45 days restores +4 shell points. Alerts cover the molt window.
- **Calibrated baselines are wired (CF-13).** The live tick resolves `CALIBRATED_SPECIES_BY_ID` and uses `SPECIES_LIFECYCLE_BASELINES[species].feedConversionRatio` (`src/farmbench/engine/livestock-tick.ts:726-731`), replacing the dead local growth constants for layer/broiler feed conversion.

## What is broken or missing now

- **CF-18 (NEW, HIGH): the production curve has a 147-day dead zone for a registered existing flock.** The 126-day rearing rule plus 21-day incubation means a layer enterprise started from the opening mature flock produces **zero eggs for 147 days** — over 40 % of the 365-day horizon. The full-cycle probe confirms production only begins at day 152. There is no tool to convert existing mature head into a `laying` batch; the only `phase: 'laying'` assignment in the tree is `poultry.ts:413`.
- The opening 60-head flock is mature and lays ~0.85 eggs/head/day when unregistered (234.6 eggs over 6 fed days); registering it discards that entirely. This is the single largest lever on a poultry-only year after fixed costs.
- Shell quality now affects both lay rate (`layerProductionFactor`) and sale price (`eggShellQualityMultiplier`, stage 7), so CF-17 is closed; no further production defect was found.

## Exact fixes

- Seed a `laying` batch from existing mature head in `registerPoultryCycle` (`src/farmbench/engine/poultry.ts:98-119`) or fall back to full output in `layerProductionFactor` (`:375-386`) when a registered herd has no batches. Add a 6-day regression comparing registered and unregistered egg output.
- Consider a shorter, explicitly published rearing window if the product decision is that a 365-day season should contain a full pullet-to-lay enterprise with meaningful lay days; do not change `PULLET_REARING_DAYS` without updating `lat.md/livestock#Poultry lifecycle and hatchery`.
