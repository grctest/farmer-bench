# Stage 1 — Identity and field state

**Stage verdict: Fully functional (source-verified).**

A tile system is per-field persisted drainage state, not a catalog water source.
`src/farmbench/catalog/data/water/water.json` contains only `domestic_well` and
`river_surface_right`; no tile entry exists there. The physical grid lives on
`FieldState.drainage` (`FieldDrainage`, `src/farmbench/engine/tile-drainage.ts:28`).

## Identity constants

| Claim | Value in source | Evidence |
|---|---|---|
| Default spacing | 15 m | `DEFAULT_TILE_SYSTEM.spacingM`, `tile-drainage.ts:96-101` |
| Default depth | 1.1 m | `DEFAULT_TILE_SYSTEM.depthM` |
| Default coefficient | 12 mm/day | `DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay` |
| Default install cost | 95,000 ¢/acre | `DEFAULT_TILE_SYSTEM.installCostCentsPerAcre` |
| Accepted design envelope | spacing 5..60 m, depth 0.3..3 m, coefficient 1..50 mm/day | `TILE_DESIGN_BOUNDS`, `tile-drainage.ts:104-118` |
| `validateTileSystem` rejects out of band | yes (RangeError) | `tile-drainage.ts:121-166` |

## State read path

| Gate | Public tool / action | Registration & schema | Handler | Persisted read | Evidence |
|---|---|---|---|---|---|
| Exposed | `get_drainage_status` | `infrastructureToolEntries` order 60.01, domain `operations`, phase `*`, `readOnly: true`; schema optional `fieldId`/`field_id` | `infrastructure.ts:1039-1148` | `field.drainage` per field | source-verified |
| Exposed | `get_field_status` | `observabilityToolEntries`; returns `drainage` copy plus `fieldWaterBudget` | `tools/registry/observability.ts:674-675` | `field.drainage`, `fieldWaterBudgetView` | source-verified |
| Exposed | `get_drainage_risk` | `observability.ts` order 1.91, phase `*`, read-only | `observability.ts:2607-2695` | WFPS, ponding, condition, blowout, effective coefficient, sediment | source-verified |
| Exposed | `get_observation` | `buildObservation` per-field drainage block | `engine/observe.ts:6110-6125` | effective coefficient, retention, tile capacity | source-verified |

`get_drainage_status` returns per field: `tileInstalled`, `tileBlowout`,
`tileConditionPct`, `effectiveDrainageMmPerDay` (via
`effectiveDrainageCoefficientMmPerDay`), `infrastructureServiceFactor`,
`outletControl`/`outletBlocked`/`outletSetDay`, `retentionPct`,
`waterwayConditionPct`, `blowoutProbability`, `enablingTool`. It does not repeat
the design spacing/depth/coefficient, but `get_field_status` returns the full
persisted `drainage` object, including `tile`.

## Invariants

`assertDrainageState` (`state/invariants-extra.ts:2550-2610`) is registered in
`STATE_INVARIANT_DOMAINS` (`state/invariants.ts:153`) and enforces fraction
bounds, design bounds, condition bounds and the 0..0.25 trafficability band.

## Findings

- None blocking. See F-06 (blowout readout omits tile age) and F-09 (dead
  `UNKNOWN_ID` branch in `get_drainage_status`).
