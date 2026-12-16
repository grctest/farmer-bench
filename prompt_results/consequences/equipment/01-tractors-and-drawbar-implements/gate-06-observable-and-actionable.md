# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action | `get_machinery_status`, `get_upkeep`, `get_observation` |
| Registration | observe/machinery domains, phase `*` |
| Handler | `tools/registry/machinery.ts#get_machinery_status` (order 43), `machineryConditionRepairProjection` |
| Engine mutation | read-only projection |
| Persisted state | reads condition, laidUp, outOfService, grounded, downtimeDays, coldStartRiskPct |
| Observation/alert | `SERVICE_DUE` (names `schedule_maintenance`), `MACHINE_GROUNDED` (names `repair_machine`), `IMPLEMENT_STRUCTURAL_BREAK` (names `repair_machine`), `FUEL_RESERVE_LOW` (names refuel in message), `FUEL_GELLING_RISK`, `MACHINE_COLD_EXPOSURE`, `FROZEN_GROUND`, `MACHINE_FIRE`, `MACHINE_SPILL`, `CALIBRATION_READINESS_ADVISORY` |
| Recovery action | named in each notice (`repair_machine`, `schedule_maintenance`, `refuel`, `calibrate_equipment`, `manage_work_windows`) |
| Buyer/disposal gate | sale view reads the same condition |
| Ledger/NAV | readout only |
| Exact source symbol | `machinery-system.ts#runScheduledMaintenance`; `machinery.ts#machineryConditionRepairProjection` |
| Evidence class | source-verified |

**Verdict: PASS with a caveat.** Alerts disclose cause, severity, machine ids
and an enabling tool before irreversible loss. Caveat: the `FUEL_RESERVE_LOW`
notice id is not day-stamped (`NOTICE-FUEL_RESERVE_LOW-<machineId>`), so the
same id is emitted once for the whole run; after a refuel and a second dry-down
the agent gets no new notice (see findings F-01-04).
