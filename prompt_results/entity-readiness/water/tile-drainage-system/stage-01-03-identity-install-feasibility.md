# Stages 1-3: identity & field state, installation & validation, feasibility gates

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime
not re-probed.

## Stage 1 - Identity and field state

The tile system is per-field `FieldDrainage` state (`src/farmbench/engine/tile-drainage.ts:28`),
not a catalog source.

| Concern | Symbol (file:line) | Evidence |
|---|---|---|
| Default grid | `DEFAULT_TILE_SYSTEM` tile-drainage.ts:70 (15 m / 1.1 m / 12 mm/day / 95,000 c/ac) | source-verified |
| Design envelope | `TILE_DESIGN_BOUNDS` tile-drainage.ts:84 | source-verified |
| Validation | `validateTileSystem` tile-drainage.ts:95 | source-verified |
| Status tool | `get_drainage_status` infrastructure.ts:881 | source-verified |

`get_drainage_status` publishes `tileInstalled`, `tileBlowout`, `tileConditionPct`,
`effectiveDrainageMmPerDay`, outlet control/blocked/set-day, retention, waterway
condition and today's storm blowout probability from persisted state
(infrastructure.ts:917-960). Verified.

## Stage 2 - Installation and validation

`install_tile` (field-work.ts:1360):
- rejects unknown field (VALIDATION_ERROR), already-tiled field (VALIDATION_ERROR,
  line 1383-1388), frozen ground `soil.temperatureC <= 0` (line 1390-1396).
- installs `DEFAULT_TILE_SYSTEM` via `installTile` (field-work.ts:1414, tile-drainage.ts:161).
- charges `tileInstallationCostCents(field.acres, system)` = acres x 95,000
  (field-work.ts:1424) and posts structures/cash once (field-work.ts:1435-1447).

`validateTileSystem` throws `RangeError` for out-of-range spacing (5..60), depth (0.3..3)
and coefficient (1..50), and non-safe-integer install cost (tile-drainage.ts:95-140).
It is also enforced at every state boundary via `invariants-extra.ts:1919`.

A failed install posts nothing (all rejects return `state` untouched). A second install
is a specific `VALIDATION_ERROR` ("field is already tiled"), not a doubled grid.

**Drift:** `install_tile` never accepts caller `spacingM`/`depthM`/
`drainageCoefficientMmPerDay` - it lists them in `ignoredArgs` (field-work.ts:1398-1406)
and always installs the default. The tool advertises no such schema, so this is
harmless but means `validateTileSystem` is only reachable through other installers
(e.g. coop-system.ts:734) and state invariants, never through this tool.

## Stage 3 - Drainage feasibility and soil-water gates

`tileDrainageForSoilWater` (tile-drainage.ts:229) applies `dailyTileDrainageMm` capped by
`effectiveDrainageCoefficientMmPerDay` (tile-drainage.ts:206-221).
`effectiveDrainageCoefficientMmPerDay` (tile-drainage.ts:185) multiplies:
design x condition x blowout(0.15) x outlet(0.25) x control x assetService.

`tileReopensField` (tile-drainage.ts:387) returns false when `!tileInstalled` or
`soilTempC < 2` (frozen soils never reopen, line 408). It never throws on a valid field
and returns false safely. The next enabling tools are `install_tile` / `repair_tile`, as
published by `get_drainage_status` (`enablingTool`, infrastructure.ts:954-958).

## Stage verdicts
- Stage 1: fully functional.
- Stage 2: fully functional (with install-arg drift noted).
- Stage 3: fully functional.
