# Stage 8 - Winter, cold and storm exposure

Verdict: **Partially functional** (source-verified). Finding G2-06.

## Claim under test

Winter heating load and storms are the defining exposures. Cold nights raise energy use; `advanceGreenhouseNight` can freeze a crop when heat fails; `applyStructureWeatherDamage` and `protectAssetsFromFlood` reach separate protected-cultivation structures through live callers; a storm/flood is observable with a recoverable path; a winter cycle is not silently treated as a summer cycle.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Cold raises energy | `greenhouseEnergyFactorForDay`: heating demand `(setpoint - outside)/10`, capped at 1, multiplies the 2,400c heat base | source-verified |
| Heat failure | Faulted inside temperature `outside + 3`; no freeze consequence (G2-06) | source-verified |
| Storm | `applyStructureWeatherDamage` (`infrastructure-assets.ts`, caller `events.ts` 1190-1204) applies to `state.structures`, which includes protected structures; 40% cap | source-verified |
| Flood | `protectAssetsFromFlood` 1680-1745; `protect_flood_assets` tool (`registry/infrastructure.ts` 818+, 895) | source-verified |
| Observability | Structure storm-damage notice; greenhouse fault/humidity alerts | source-verified |
| Recovery | `repair_structure`, `manage_greenhouse service`, flood protection, disable/re-enable | source-verified |
| Winter vs summer | Energy factor and equilibrium read the day's weather; there is no seasonal shortcut | source-verified |

## Notes

- G2-06 is the gap: the cold-night consequence is disease/energy, not crop freezing.
- Protected structures are ordinary structures for weather damage, so storm/flood reach them.
