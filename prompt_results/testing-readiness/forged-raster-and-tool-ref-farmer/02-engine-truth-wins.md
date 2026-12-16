# Path 2 - Engine truth wins

Claim under test: zone commits and prices must read the persisted grid, not the
observed summary (`lat.md/spatial-internals.md#Cell kernels`,
`lat.md/scoring.md#Schema, observation and NAV`).

## Source evidence (source-verified)

- Zone commits: `applyZoneCompletion` (`src/farmbench/engine/scheduler/zone-commit.ts`)
  reads the persisted order and `zoneFactor = factor^(zoneAcres/orderAcres)`
  from order state, idempotent per zone bit; it never consults a tool response.
- Grid settlement: `gridQualityFactorFor` reads the closed `q_day` in the live
  grid entry written by `applyGridTickToState`, which runs inside the agronomy
  tick on `FarmState` (`src/farmbench/engine/spatial/grid-tick.ts`).
- Sales price: `settledLotPriceCents` consumes the persisted lot and market
  state; `sell_spot` etc. read `FarmState`, not a previous tool view.
- The dispatcher validates arguments against each tool's schema, and no schema
  declares a grid-summary object.

## Observed state changes

Grid layers change only through the tick; zone commits stamp the order.

## Rejection codes

`VALIDATION_ERROR` for unknown arguments; zone errors
`ZONE_NOT_MATURE`/`ZONE_PHI_BLOCKED`/`ZONE_FAILED`.

## Score effect

NAV and yield derive from the engine grid and lot state.

## Verdict

PASS (source-verified).
