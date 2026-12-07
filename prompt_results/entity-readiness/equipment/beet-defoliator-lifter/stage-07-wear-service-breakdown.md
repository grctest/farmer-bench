# Stage 07 - Wear, service and breakdown

**Stage question:** Does `applyMachineWear` compute the bounded per-period wear and persist hours/condition; do the 100-hour and 500-km service clocks count down; and does `runScheduledMaintenance` debit the published service cost with a live breakdown roll?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Wear = min(5, hours x wearFactor x 0.1 x weather multiplier) | src/farmbench/engine/machinery.ts#applyMachineWear (276) | source-verified | Confirmed |
| Service interval 100 h and 500 km | src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS (252), #MACHINE_SERVICE_DISTANCE_KM (642), #machineHoursUntilService (257), #machineServiceOverdue (730) | source-verified | Confirmed |
| Scheduled maintenance debits 2% of value + 12,000 c | src/farmbench/engine/machinery.ts#machineMaintenanceCostCents (267); machinery-system.ts#runScheduledMaintenance (2614) | source-verified | Confirmed |
| Breakdown hazard formula and 0.6 combined cap | src/farmbench/engine/machinery.ts#breakdownHazard (317); machinery-system.ts createMachinerySystem | source-verified | Confirmed |
| Neglect and cold uplift are applied on a live Night roll with a notice | src/farmbench/engine/machinery-system.ts#createMachinerySystem; machinery.ts#machineryNeglectUpliftPct (746) | source-verified | Confirmed |

## Trace

Night work tick -> applyMachineWear -> condition/resale write -> breakdownHazard(+neglect+cold) -> rollBreakdown -> outOfService/readyTick -> order pause -> runScheduledMaintenance. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- The wear, service and hazard math is source-verified and matches the prompt formulas.
- The odometer runs on every phase in every ruleset through `applyMachineOdometer`, so the 500-km seam is live.
