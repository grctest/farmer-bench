# Gate 7 — Recoverable at real cost

**Verdict: Pass with caveat (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | `repair_burst_pipe`, `winterise_irrigation`, `servicePivot`, `buy_water_right`, `test_well`, `repair_infrastructure_asset`, `repair_structure`, trough heater |
| Handler | `tools/registry/infrastructure.ts:599`; `createWinteriseIrrigationWorkOrder` (`registry-work-orders.ts:2277`); `servicePivot` (`water-operations.ts:600`) |
| Engine mutation | clears burst stamp + marker (`clearBurstFromField`, `water-rights.ts:1051`); stamps winterised (`:1139`); raises uniformity (`water-operations.ts:627`) |
| Scheduler / Night caller | recharge via `postLedgerEntry` |
| Persisted state | stamp/marker removed; winterised year; uniformity |
| Observation | result `data` names `settledFrom` and `enablingTool` (`infrastructure.ts:686-690`) |
| Recovery action | listed above |
| Buyer / disposal gate | n/a |
| Ledger / NAV | winterise 6,000¢; burst 65,000¢ once; pivot 6,000¢; well test 25,000¢; trough heater 3,500¢ |
| Exact source symbol | `clearBurstFromField`, `applyWinteriseCompletion` |
| Evidence class | source-verified |

Bounded and once-only: `repair_burst_pipe` skips charging when `burstCostPosted` (`infrastructure.ts:634-647`); `clearBurstWithSpillContainment` is replay-idempotent by deterministic spill id (`water-operations.ts:892`). History is retained (`winterisedYearIndex`, spill record). Caveat: the Night charge itself is not funds-guarded (F11-3).
