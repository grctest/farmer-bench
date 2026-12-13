# Stage 6 - Wear, service and breakdown

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Service due at 100 engine hours or 500 km | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` (100), `#MACHINE_SERVICE_DISTANCE_KM` (500), `#machineHoursUntilService`, `#machineServiceOverdue` | source-verified |
| Maintenance cost 2% of value + 12,000 c | `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` | source-verified |
| Breakdown hazard `min(.25, .01 + .15 x ((100-condition)/100) x min(1, hours/10))` | `src/farmbench/engine/machinery.ts#breakdownHazard` | source-verified |
| Neglect and cold uplift with combined cap 0.6 | `src/farmbench/engine/machinery.ts#machineBreakdownProbability`, `#machineryNeglectUpliftWithLedger` | source-verified |
| Breakdown sets out-of-service, readiness 2 days (5 if condition < 20), pauses bound orders | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (breakdown branch), `src/farmbench/engine/machinery.ts#readyTickAfterDays` | source-verified |
| Recovery via scheduled maintenance | `src/farmbench/tools/registry/machinery.ts` (`schedule_maintenance`); `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | source-verified |
| Odometer accumulates every Night in every ruleset and resets on service | `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`, `#runScheduledMaintenance` (`odometerKm: 0`) | source-verified |

## Notes

- `runScheduledMaintenance` is a Night pass: a crossed interval is a live debit, not a reminder; insufficient cash defers with a `MAINTENANCE_DEFERRED` notice and no partial posting.
- A breakdown on a loaded haul pauses the order and posts the machine's workshop state (`partsStatus`, `workshopJobId`); the order resumes through the repair flow.
- Roll is seeded (`rollBreakdown`), deterministic per machine/day/phase/year. No runtime breakdown was probed.
