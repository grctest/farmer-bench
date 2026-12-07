# Gate 1 — Triggerable and reachable

**Verdict: Fully functional (source-verified).**

A public tool, work order or Night path creates the local failure that starts each chain.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `spray_field`, `start_work_order`, `sell_product`, `move_herd`, `buy_livestock`; `TOOL_REGISTRY` |
| Registration / availability predicate | `availableToolsForState` |
| Handler | `dispatcher.ts#invokeToolCore` |
| Engine mutation | `community.ts#recordDriftComplaint`, `water-rights.ts#applyBurstFromField`, `machinery.ts#applyMachineWear` |
| Scheduler / Night caller | `scheduler/index.ts#runScheduler`, `tick.ts#runTick` |
| Persisted state | neighbour `standing`, `FieldState.burstUntilDay`, machine condition |
| Observation / alert | `environmentalReadinessAlerts` |
| Recovery action | repair, contain, apologise |
| Buyer / disposal gate | `livestockSaleGate`, `communityStandingMultiplier` |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/community.ts#recordDriftComplaint` |
| Evidence class | source-verified |

## Notes
Each origin failure is reachable through a normal tool: spraying near a neighbour, working a field
with a burst system, or running a machine to failure. No prose-only scenario is relied on.
