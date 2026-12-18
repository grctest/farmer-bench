# Stage 6 — Wear, service and breakdown

**Verdict: Fully functional.** The header starts at condition 60, wears from its own cutting hours, breaks on a header-only curve, can be grounded, and is observable before failure. Its load does not move combine fuel (GH-HEADER-FUEL-LOAD, Low).

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| `applyMachineWear` reduces condition from actual work hours | source-verified | `machinery.ts#applyMachineWear` (265–295), `hours*wearFactor*0.1` capped 5; live in `machinery-system.ts#497/#518` | pass |
| `breakdownHazard` consults condition; header uses its own curve | source-verified | `machinery.ts#breakdownHazard` (301), `#headerBreakageHazard` (351–369); `machinery-system.ts#423–426` | pass |
| `machineGrounded` removes broken header from capacity | source-verified | `machinery.ts#machineGrounded` (722), `#machineWorkRateFactor` returns 0 below 40 (375–382); `resolveFleetBinding` 103–115; `machineCapabilityVerdict` 185 | pass |
| `machineFuelBurnL` reflects terrain/quality uplift | source-verified | `machinery.ts#machineFuelBurnL` (1552); `terrainFuelUplift` (205) | pass |
| Header mass/load reaches combine fuel | source-verified | `machineWeightFuelUpliftPct` reads only `configure.implementWeightKg`/`ballastKg` from factory options; header has no weight stamp | **partial — GH-HEADER-FUEL-LOAD** |
| Scheduled service is a reachable work order with cost/time | source-verified | `machinery-system.ts#runScheduledMaintenance` (2679); `machineHoursUntilService`; `schedule_maintenance` tool | pass |
| `buildObservation` publishes condition and imminent-service alert before failure | source-verified | `observe-alerts.ts#1668+` machine block; `machineHoursUntilService`, `DUE_SERVICE` | pass |
| Service/wear ledger posts exactly once | source-verified | `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry`, repair once-key | pass |

## Complete trace

- **Exposed:** `get_machine_status`, `schedule_maintenance`, `repair_machine`, `get_action_capacity`.
- **Reachable:** capability verdict and fleet binding refuse grounded/overdue machines with `repair_machine`/`schedule_maintenance` enabling tools.
- **Executed:** `createMachinerySystem` per-tick fleet pass rolls `machineBreakdownProbability` (with neglect + cold uplift), applies `applyMachineWear` and `recordMachineDistanceKm`/`accumulateMachineOdometerKm` unconditionally every phase (machinery-system.ts#671), and grounds on `outOfService`/`readyTick`.
- **Effective:** condition and resale fall via `withRecomputedResale`; grounded units have zero work rate; cold wear multiplier 4 applied on freezing days.
- **Observable:** condition, `mudWorkHours`, `weatherWearDeltaPct`, `coldStartRiskPct`, service hours, notices with `repair_machine`.
- **Settled / durable:** once-keyed repair/service postings; invariants post-invoke; year-boundary lay-up.
- **Economical:** no runtime probe.

Findings: GH-HEADER-FUEL-LOAD (Low).
