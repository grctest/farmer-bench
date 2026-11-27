# Stage 2 — Threshold table

Question: compare `spatialNutrientSprayThresholdTable` rows with the legacy whole-field burn triggers — is the table the authority?

## Source-verified values

`src/farmbench/engine/spatial-nutrients-spray-health.ts:77-106` pins the constants: `N_BURN_RATIO_TRIGGER = 1.4`, `N_BURN_FLOOR = 0.3`, `N_BURN_SLOPE = 0.25`; `PK_BURN_RATIO_TRIGGER = 25`, `PK_BURN_FLOOR = 0.7`, `PK_BURN_SLOPE = 0.05`, `PK_BURN_MIN_SOIL_KGHA = 1500`; `SPRAY_OVER_RATE_TRIGGER = 1.5`, `SPRAY_BURN_SLOPE = 0.4`, `SPRAY_DAMAGE_CAP = 0.5`. `#spatialNutrientSprayThresholdTable:117-192` renders exactly those literals into rows whose `legacySource` names `crop-nutrients.ts` / `crop-operations.ts`.

## Runtime probe [runtime-probed]

`pure.ts` printed the first four rows: `soilN/totalN > 1.4`, `max(0.3, 1-(ratio-1.4)*0.25)`, `soil/total > 25 && soil > 1500 kg/ha`, `max(0.7, 1-(ratio-25)*0.05)` — internally consistent with the constants.

## Caller status [source-verified]

A repo-wide grep found **no production caller** of `spatialNutrientSprayThresholdTable`; it is referenced by its own definition/comment and by tests only. The actual authorities are the constants plus `burnFactorsForSoil` (called by `crop-nutrients.ts:292` and `kernels.ts#nutrientCellTick:155`) and `sprayDamageForDeposit` (called by `crop-operations.ts:811`).

## Verdict

**Values match; authority does not.** The table is a parallel unpublished record, not the single source consumed by the scalar path. If a constant changes, the table string updates (it interpolates constants) but no runtime reader sees it. This is F3.

## Fix

Make the table the rendered view of a single exported spec object that both `burnFactorsForSoil` and the grid kernel consume, and expose it through a `get_spatial_thresholds` observe tool so an agent can discover triggers before applying inputs. Add a guard test tying table rows, constants and kernel curves.
