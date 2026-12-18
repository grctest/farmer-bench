# Stage 7: Power and load

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_power_status` (order 80, `*`), `report_grid_outage` (79, `*`), `refuel_generator`, `buy_automation`, `service_automation`, `get_automation_status`. |
| Reachable | PASS | Power seam is optional; with no seam `powerAvailable` returns true. During an outage the path is generator-capacity vs installed load. |
| Executed | PASS | `powerAvailable` is called by the rule loop and the asset loop before execution. |
| Effective | PARTIAL | 8 kW is counted whenever condition > 0, even for an unbound controller with no dryer; a load above the single generator's 20 kW stops all automation and cannot be raised. |
| Observable and recoverable | PASS | `get_automation_status` publishes `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`; `get_power_status` publishes grid, fuel, reserve alert, paused assets indirectly through observation. `refuel_generator` and `report_grid_outage` exist. |
| Settled and durable | PASS | Outage days and generator fuel persist; `advancePowerNight` burns fuel and decrements once per Night. |
| Repeatable and economical | PARTIAL | Fuel carries outages; the 8 kW load of a non-working asset consumes headroom. |

## Trace

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `get_power_status { generatedKwh? }`, `report_grid_outage { days, cause?, extend? }`, `refuel_generator { litres, source?, grade? }`. |
| Registration/availability predicate | Operations/infrastructure entries, phase `*` (power reads) or `M/A/E` (refuel); no state predicate. |
| Handler | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` → `reportGridOutage` / `powerAvailable` / `lowGeneratorReserveAlert`. |
| Engine mutation | `reportGridOutage` writes `extendedSystems.power`; `installGenerator` adds capacity/fuel; `advancePowerNight` burns fuel and decrements the outage. |
| Scheduler/Night caller | `runNightAutomations` checks `powerAvailable`, then calls `advancePowerNight` at the end. |
| Persisted state/invariants | `PowerState` validated by `assertLeverageState` and `assertPowerAvailabilityParity` (opt-in bucket). |
| Observation | `observation.infrastructure.power` (grid, cause, outage days, fuel, kW, load, reserve hours, paused assets) and the `GENERATOR_LOW_RESERVE` alert. |
| Ledger/NAV settlement | Generator fuel on outage nights debits `utilities` / credits `cash`; opt-in power-availability bucket writes down automation capital. |
| Exact source symbol | `src/farmbench/engine/power-system.ts#powerAvailable`, `#generatorUsable`, `#installedAutomationLoadKw`, `#advancePowerNight`, `#installGenerator`, `#lowGeneratorReserveAlert`; `src/farmbench/engine/automation-assets.ts#automationLoadKw`, `#automationLoadWithinBackup`. |

## Entity-specific checks

- **8 kW gate.** `installedAutomationLoadKw` sums `AUTOMATION_POWER_KW[kind]` for assets with condition > 0; the controller contributes 8. `powerAvailable` returns true with a live grid or no seam, and during an outage requires `generatorKw × generatorInfrastructureFactor ≥ installedAutomationLoadKw`.
- **Grid outage with insufficient backup returns `power_unavailable`.** The rule loop records `{ applied:false, reason:'power_unavailable' }` and appends a `POWER_UNAVAILABLE` notice; the asset loop does the same per asset. `powerAvailable` is the single predicate (`automationLoadWithinBackup` simply delegates to it).
- **Next enabling tools.** `POWER_UNAVAILABLE` resolves to `get_power_status` in the notice map; `GENERATOR_LOW_RESERVE` to `refuel_generator`; `STORM_GRID_OUTAGE` to `report_grid_outage`. The `POWER_UNAVAILABLE` message text says "Refuel the generator or buy_automation", but a second `generator_auto_transfer` is refused `ALREADY_INSTALLED`, so the capacity case has no recovery.
- **Load is counted for idle assets.** The filter is only `conditionPct > 0`; rule binding, dryer presence and power state do not affect the load. A dead controller still consumes 8 kW of the 20 kW generator.
- **Reserve readouts disagree in basis.** `generatorReserveHoursForState` divides fuel by load (200 L / 8 kW = 25 h), while `lowGeneratorReserveAlert` and `advancePowerNight` burn a flat 1 L/night at 20 kW, giving ~200 nights. Both are source-derived but describe different quantities.

## Findings

- `GDC-04` **Medium** - idle/unbound/worn controller still draws 8 kW and posts recurring charges.
- `GDC-05` **Medium** - no backup-capacity upgrade path above 20 kW; misleading `POWER_UNAVAILABLE` hint.
- `GDC-20` **Low** - `get_automation_status.backupCapacityKw` ignores worn generator condition while `loadWithinBackup` does not; reserve hours vs nights differ.

Back to the [pack index](README.md).
