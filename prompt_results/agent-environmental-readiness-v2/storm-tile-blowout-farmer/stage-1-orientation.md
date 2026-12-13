# Stage 1 - Orientation: tile condition, drainage capacity and sediment status

## What works (source-verified)

- `get_drainage_risk` (order 1.91, observe, phase `*`, read-only) returns water-filled pore space,
  pond depth, slope, `tileInstalled`, `tileBlowout`, `tileConditionPct`, outlet state,
  `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `blowoutProbability`, `sedimentLossKgHa`
  and an `enablingTool` (`repair_tile` when tiled, else `install_tile`)
  (`src/farmbench/tools/registry/observability.ts#getDrainageRisk`).
- `get_drainage_status` (operations, order 60.01) adds the per-field tile design, retention,
  waterway condition, a storm blowout probability and enabling tool
  (`src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`).
- `get_erosion_status` (order 1.92) publishes season soil loss, P/K runoff and waterway sediment
  with the cover-management lever.
- Observation alerts name a blown-out run and its fix: "effective drainage is throttled to 15%;
  call repair_tile" with `enablingTool: 'repair_tile'`
  (`src/farmbench/engine/observe-alerts.ts`). `get_work_orders` exposes the queued repair order.

## What is broken or missing

- **The quoted blowout probability is not the hazard that fires.** `get_drainage_risk` calls
  `blowoutProbabilityForField({field, rainMm})` without `storm: true` and without wind, so it
  quotes the plain-rain curve; `get_drainage_status` uses the storm formula but with regional
  `weatherForRunDay`; the Night roll uses `weatherForField` plus `storm: true` and field wind
  (`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`). Three different
  numbers for one hazard (STB-06).
- No waterway configuration or maintenance is exposed: `install_tile` ignores a caller
  `waterwayFraction` (echoed as ignored) and defaults it to 0
  (`src/farmbench/tools/registry/field-work.ts`), so the waterway readout is always the default.
- No repair-order status on the drainage readout; the agent has to cross-read work orders.

## How to fix

1. Resolve field-local weather with `weatherForField` and pass `storm: true` with wind in both
   status reads, so the quoted probability matches the roll.
2. Accept a bounded `waterwayFraction` on `install_tile` and add a waterway maintenance action.
3. Include the pending `repair_tile` order id/status in `get_drainage_risk`.
