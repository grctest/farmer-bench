# Stage 6 — Alerts

`waterOpsAlerts`, `thermalReserveForHerd`, and whether warnings precede losses.

## What works

- `waterOpsAlerts` ([[src/farmbench/engine/water-operations.ts#waterOpsAlerts]]) surfaces due frost arms (high) and the last three non-clear trough checks (medium) into the observation alert list ([[src/farmbench/engine/observe-views.ts#buildObservationViews]]).
- `thermalReserveForHerd` ([[src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd]]) computes cold danger from wind chill, applies shelter relief, and writes `WATER_AVAILABILITY_LOW` and `COLD_STRESS_DANGER` notices from the nightly pass.
- `herdHasTickReserves` emits `STOCK_WATER_FROZEN`, `WATER_SYSTEM_FAILED` or `STOCK_WATER_PUMP_FAILED` with an enabling tool for pump failures.

## What is broken or missing

- There is no proactive frozen-water alert keyed on the forecast. `waterOpsAlerts` only replays past checks; `reserveAlerts` only fires with a real `tMinC`, and the observation path passes the 10 C default. On the first sub-zero night of a season the agent gets no warning before intake drops.
- The `STOCK_WATER_FROZEN` notice's enabling hint names the nonexistent `heat_trough` tool rather than `manage_water_ops`.
- `thermalReserveForHerd` retains `frozenFraction` into `waterQuality` but does not raise an alert that the trough is unheatable this night; the opportunity to install a heater is implicit.

## How to fix

Add a forecast-driven alert in `reserveAlerts`/`waterOpsAlerts` that fires when tomorrow's `tMinC <= 0` and the herd is unheated, naming `manage_water_ops` heater; pass the real `tMinC` through the observation path. See findings F-H2 and F-M3.
