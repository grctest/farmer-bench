# Gate 04 — Propagating

A failed unit reaches the paired machine, queued orders, fields, crew, contractors, fuel, and shared capacity through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Paired unit | both power unit and implement gated | src/farmbench/engine/scheduler/machine-capability.ts |
| Capacity drop | serviceable fleet only, floor never phantom | src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState |
| Order queue | paused orders wait on resume decision | src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision |
| Night resume | resume re-validates serviceable machine | src/farmbench/engine/scheduler/index.ts#createSchedulerSystem |
| Contractor path | custom work settled exactly once | src/farmbench/engine/finance.ts#isCustomWorkSettled |
| Custom-hire parity | completion key shared across outlets | src/farmbench/engine/finance.ts#customWorkCompletionKey |
| Fuel coupling | reserve burn stalls dependent work | src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L |
| Field coupling | missed window persists as field loss | src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder |
| Revenue coupling | downstream enterprise revenue falls | src/farmbench/engine/scoring.ts#computeNav |
| Alert fan-out | affected ids named in observation | src/farmbench/engine/observe-alerts.ts#domainObservationAlerts |

Verdict: Pass

Evidence class: source-verified
