# Stage 06 — Outage and grid interaction — power export meter

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `reportGridOutage` sets `gridUp=false` with bounded days | `engine/power-system.ts:167-196` |
| source-verified: `powerAvailable` derives from grid/generator/load | `engine/power-system.ts:155-164` |
| source-verified: settlement refuses export while grid down, meter intact | `engine/power-system.ts:490-500` |
| source-verified: storm outage path calls `reportGridOutage`; Night calls `advancePowerNight` | `engine/power-system.ts:293-318,232`; `engine/automation.ts:640` |
| source-verified: outage tool publishes `powerAvailable` and notices | `tools/registry/operations.ts:979-986` |

## Full implementation trace

**Public tool/action.** `report_grid_outage` (`operations.ts:979`) and the storm event path (`engine/events.ts:678`) mark the grid down; `get_power_status` discloses availability.

**Registration/availability.** Outage reporting is handler-validated (`MAX_OUTAGE_DAYS`, integer days); export settlement remains callable but fails closed.

**Handler → engine mutation.** `reportGridOutage` sets `gridUp:false` and `outageDaysRemaining`; `powerAvailable` returns generator-derived availability only when the grid is down. `settlePowerExport` returns `GRID_DOWN` with the intact meter balance and `get_power_status` as enabling tool before any ledger write. `advancePowerNight` burns generator fuel and decrements outage days; `stormOutageDays` maps a storm event to a bounded outage.

**Scheduler/Night.** Outage recovery runs at Night through the power/automation systems.

**Persisted state/invariants.** Meter balance is preserved during an outage — no cash is minted from a grid-down meter.

**Observation/alert.** `get_power_status` publishes availability, generator fields and low-reserve alert; settlement rejection names the status tool.

**Ledger/NAV/settlement.** No posting while grid down; the same kWh can settle once the grid returns.

## Conclusion

Outages gate export rather than merely publishing a notice. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
