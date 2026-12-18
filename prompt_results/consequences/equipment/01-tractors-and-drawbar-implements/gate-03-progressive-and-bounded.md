# Gate 3 - Progressive and bounded

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`,
`pragmatist`, 365 days. No probe authorized.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Repeated `start_work_order`/`activate_work_order`, `trafficOverride`, `depthCm`/`passes`, `configure_machine`, omitted `calibrate_equipment`/`schedule_maintenance`, Night exposure. |
| Registration/availability predicate | Same machinery/scheduler entries; the hazard functions are called by the Night pass or dispatch, not by the caller. |
| Handler | `machinery-system.ts#createMachinerySystem`; `scheduler/index.ts#runScheduler`. |
| Engine mutation | `machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineryNeglectUpliftPct`, `#machineryNeglectUpliftWithLedger`, `#machineColdExposureLossPct`, `#machineFireLossPct`; `machinery-system.ts#tillageImplementBreakageHazard`; `crop-operations.ts#applyFieldOperationCompletion`. |
| Scheduler/Night caller | Night machinery pass and dispatch tick. |
| Persisted state | condition, engineHours, mudWorkHours, weatherWearDeltaPct, coldExposureCount, compaction, deepCompaction, rootingDepthCm, residueKgHa, weedSeedbank. |
| Observation/alert | `get_machinery_status`, `MACHINE_COLD_EXPOSURE`, `IMPLEMENT_STRUCTURAL_BREAK`, service notices. |
| Recovery action | `repair_machine`, `schedule_maintenance`, `lay_up_machine`. |
| Buyer/disposal gate | resale and auction read the accumulated condition/hours. |
| Ledger/NAV settlement | resale in `computeNav`; repair/service postings. |
| Exact source symbol | `machinery.ts#applyMachineWear`; `#breakdownHazard`; `machinery-system.ts#tillageImplementBreakageHazard`. |
| Evidence class | source-verified |

## Bounds read in source

| Consequence | Bound |
|---|---|
| Wear per pass | `Math.min(5, hours * wearFactor * 0.1 * weather * (1 + overload))` - at most 5 condition points per tick |
| Weather wear | mud x2.5, frozen x1.6, forced traffic x1.5, cold-season `COLD_WEAR_MULTIPLIER` x4 |
| Breakdown | `breakdownHazard` caps at 0.25; `machineBreakdownProbability` caps the uplifted total at 0.6 |
| Neglect | ledger debt points capped at 40 in the proxy; uplift from `neglectUpliftPct` |
| Cold exposure | annual night cap `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`; loss capped at 8 points; each night scales by `1/(1 + 0.25 * count)` |
| Fire | 0.02 per machine-year converted over 365 nights; severity loss 15/25/35; downtime 5 days |
| Structural implement break | cap `TILLAGE_IMPLEMENT_BREAKAGE_MAX_PROBABILITY = 0.12` |
| Tank draw | never below `FUEL_TANK_RESERVE_L = 5`; a dry draw consumes usable litres and stalls |
| Soil | compaction/deepCompaction clamped 0..1; rooting depth 60..200 cm |
| Repair | gain bounded by condition 100; cost from the current resale basis |

## Required proof

Repeated wet tillage: `applyFieldOperationCompletion` computes
`compactionAfterPass` from water-filled pore space; above 0.85 it adds a 0.15
wet base and `compactionUplift`, and `compactionRetention` is floored only by
the 0.7/0.15 formulas. Progress is therefore monotone under repeated wet passes
but clamped at 1 - no unbounded integer. `machinePhysicsForOrder` reads the
implement's configured weight/pressure, so a heavier configured outfit adds a
bounded uplift.

Deliberate `trafficOverride` on untrafficable ground is priced through
`weatherWearMultiplier` (x1.5) and `terrainFuelUplift` (+10%) instead of being
free.

## Verdict: PASS (source-verified)

Every accumulating consequence has an explicit clamp; no path resets condition
arbitrarily. The one open bound issue is the lay-up protection window
spanning two years (F-01-01), which is a scoping bug rather than an unbounded
accrual.
