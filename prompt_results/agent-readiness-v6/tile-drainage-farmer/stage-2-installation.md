# Stage 2: Installation — tile-drainage-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`install_tile`: field aliases, spacing/depth/coefficient bounds, frozen-ground and cash gates, catalog-derived cost, ledger posting, and the registry `*` phase versus dispatcher mutation locks.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry | `install_tile`, `field_work`, phase `*`, catalog cost description | source-verified |
| Aliases | `fieldId`/`field_id` | source-verified |
| Design bounds | `validateTileSystem` enforces `TILE_DESIGN_BOUNDS` on spacing/depth/coefficient; handler catches `RangeError` as `VALIDATION_ERROR` | source-verified |
| Additional guards | Already-tiled and frozen-ground (`temperatureC <= 0`) refusals | source-verified |
| Caller fractions | `wetSpotFraction`, `waterwayFraction`, `tileCondition`, `waterwayCondition` bounded to 0..1 | source-verified |
| Cost authority | `tileInstallationCostCents(field.acres, system)`; `installCostCentsPerAcre` is not caller-settable | source-verified |
| Ledger | `structures` debit / `cash` credit posted once | source-verified |
| Persisted state / invariant | `assertDrainageState` bounds design envelope and trafficability gain 0..0.25 | source-verified |
| Phase | Registry `*` but `invokeToolCore` refuses mutations during forced night sessions with `PHASE_NOT_ALLOWED` | source-verified |

## Positive path

A valid in-bounds design on a thawed, untiled, affordable field posts one ledger entry and persists the drainage record.

## Negative / guard path

Out-of-bounds coefficient, frozen ground, duplicate install or insufficient cash returns a specific non-destructive code with no posting. Prior TD-01 is **closed**.

## Exact source citations

- src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries (install_tile)
- src/farmbench/engine/tile-drainage.ts#validateTileSystem#TILE_DESIGN_BOUNDS#tileInstallationCostCents#installTile
- src/farmbench/engine/state/invariants-extra.ts#assertDrainageState
- src/farmbench/runner/dispatcher.ts#invokeToolCore

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
