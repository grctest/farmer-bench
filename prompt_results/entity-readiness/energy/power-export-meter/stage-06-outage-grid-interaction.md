# Stage 06 — Outage and grid interaction — power export meter

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: outage reporters | `engine/power-system.ts#reportGridOutage:167, #stormOutageDays:293, #advancePowerNight:232` |
| source-verified: availability gate on settlement | `engine/power-system.ts#settlePowerExport:490` |
| source-verified: storm caller | `engine/events.ts:666` |

## Full implementation trace

**Public tool.** `report_grid_outage` (`tools/registry/operations.ts:969`) and `get_power_status`.

**Engine mutation.** `reportStormGridOutage` calls `reportGridOutage` with a bounded cause-stamped outage; `advancePowerNight` decrements nights and burns generator fuel.

**Export gate.** `settlePowerExport` refuses `GRID_DOWN` while `powerAvailable` is false; the meter balance stays intact.

**Observation.** `lowGeneratorReserveAlert` and power notices disclose the outage and `refuel_generator`.

## Conclusion

Outages gate export cash rather than only publishing a notice. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
