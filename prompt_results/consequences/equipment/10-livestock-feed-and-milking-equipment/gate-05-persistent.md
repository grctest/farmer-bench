# Gate 5 — Persistent

Health, SCC, contamination flags, spoilage, temperature history, wear, hours and service debt survive ticks, phases and years.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Upkeep reads persisted machine/herd clocks | `src/farmbench/engine/machinery.ts#machineServiceOverdue` |
| Registration/availability | Grounded assets stay out of service until repaired | `src/farmbench/engine/machinery.ts#machineGrounded` |
| Handler | Tank tick carries temperature history forward | `src/farmbench/engine/dairy-operations.ts#dairyTankTick` |
| Engine mutation | Wear and breakdown state persist per machine | `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Scheduler/Night caller | Night passes re-derive from persisted state only | `src/farmbench/engine/livestock-tick.ts#dairyTankTick` |
| Persisted state | SCC/health/ration state not reset by phase change | `src/farmbench/engine/livestock-ration.ts#herdRationStatus` |
| Observation/alert | Alerts re-arm from the same persisted truth | `src/farmbench/engine/herd-health-programme.ts#herdHealthAlerts` |
| Recovery | Lay-up year-scoped without wiping debt | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` |
| Buyer/disposal | Dump/loss history persists to settlement | `src/farmbench/engine/dairy-operations.ts#dumpedMilkLossCents` |
| Ledger/NAV settlement | Multi-year NAV reconciles without silent healing | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Pass
Evidence class: source-verified
