# Stage 1 - Orientation

## What works (source-verified)

- `get_herd_status` publishes tank temperature, dump share, SCC, mastitis, withdrawal and lactation state for dairy herds (`HerdDetailView`), and the dairy desk reads the same observation.
- `manage_dairy action=status` and `bulkTankObservation` publish tank temperature and dump share; `manage_dairy cool` is the mitigation.
- The day's ambient heat is the tMax from the regime-aware `weatherForRunDay`, visible in the forecast.
- The cooler seam (`HerdCoolerState`) is persisted per herd with capacity and service state.

## Gaps for an agent

- The tank's projected temperature for tonight is not shown; the agent sees the current temperature and the forecast but must model `nextTankTempC` itself (Low).
- Cooler-failure event status is visible only through the event list, not on the dairy desk (Low).

## Verdict

**Exposed and functional**.
