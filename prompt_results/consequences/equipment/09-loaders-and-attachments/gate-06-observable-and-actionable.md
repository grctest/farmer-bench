# Gate 6 — Observable and actionable

Attachment, fuel/service, breakdown, construct-defect, storm, crop and safety alerts disclose cause, severity, ids, deadline and enabling tool, except misuse/overload/contamination which have no alert writer.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Status tools expose machine and infra state | `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` |
| Registration/availability | Drainage status and asset inspection registered | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` |
| Handler | Observation builder aggregates alerts with enabling tools | `src/farmbench/engine/observe.ts#buildObservation` |
| Engine mutation | Spill Night pass posts named notices per onset tick | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Scheduler/Night caller | Night tick rebuilds observations after mutations | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Notices carry machine/asset ids and onset ticks | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Observation/alert | Breakdown and service alerts name recovery actions | `src/farmbench/engine/machinery.ts#machineHoursUntilService` |
| Recovery | Repair quotes name parts, delays and downtime | `src/farmbench/engine/machinery.ts#repairQuoteCents` |
| Buyer/disposal | Auction quotes disclose condition basis | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Compliance violations recorded with cause | `src/farmbench/engine/compliance.ts#recordViolation` |

MISSING — misuse/overload/contamination alerts: no writer names the wrong attachment,
the overload ratio, or the enabling reconfiguration tool before loss.

Verdict: Partial
Evidence class: source-verified
