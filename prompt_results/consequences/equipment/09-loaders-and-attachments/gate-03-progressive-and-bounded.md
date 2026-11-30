# Gate 3 — Progressive and bounded

Wear, fuel draw, breakdown hazard, defect condition, compaction and debt worsen under explicit clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Repeated construct orders accrue hours and fuel burn | `src/farmbench/engine/machinery.ts#machineFuelBurnL` |
| Registration/availability | Fuel burn settled against reserve, never negative phantom fuel | `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` |
| Handler | Wear applied per operating hour with weather multiplier | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` |
| Engine mutation | Breakdown hazard rises as condition/service debt grows | `src/farmbench/engine/machinery.ts#breakdownHazard` |
| Scheduler/Night caller | Night pass compounds neglect via uplift on worn machines | `src/farmbench/engine/machinery.ts#machineryNeglectUpliftPct` |
| Persisted state | Service-overdue and hours-until-service clocks persist | `src/farmbench/engine/machinery.ts#machineServiceOverdue` |
| Observation/alert | Cold-start failure risk and cold exposure loss are bounded | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` |
| Recovery | Service, lay-up and repair reset clocks at posted cost | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` |
| Buyer/disposal | Progressive condition loss lowers quotes monotonically | `src/farmbench/engine/machinery.ts#repairQuoteCents` |
| Ledger/NAV settlement | Integer-cent settlement with invariant checks, no instant reset | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

MISSING — overload-magnitude progression: `src/farmbench/engine/application-constraints.ts#loaderOverloadWearUpliftPct`
is a bounded 0..1 pure helper with no caller, so overloaded lifts degrade at the base
rate instead of an uplifted rate.

Verdict: Pass (base progression live; overload uplift helper-only, tracked as finding F-L2)
Evidence class: source-verified
