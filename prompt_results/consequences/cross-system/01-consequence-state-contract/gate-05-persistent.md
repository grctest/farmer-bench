# Gate 5 — Persistent

**Verdict: Partially functional (source-verified).**

Cause, severity and stamps survive ticks/phases/years, but exactly-once stamps rest on
a bounded log that can be overrun within a single day.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `husbandry_task`, `manage_storage` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | `care.ts#recordCareTask` (appends to `recentTasks`), `drying.ts#dryGrainLot` |
| Scheduler / Night caller | `tick.ts#runTick` |
| Persisted state | `HerdCareState.recentTasks`, `InventoryLotState.heatDamageApplied`, `FieldState.serviceCreditPostedYearIndex` |
| Observation / alert | `namedDeadlines` |
| Recovery action | paid chore |
| Buyer / disposal gate | `livestockSaleGate` |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/care.ts#MAX_CARE_TASK_RECORDS` |
| Evidence class | source-verified |

## Notes
- `MAX_CARE_TASK_RECORDS = 20` (`care.ts:169`) and `recentTasks` is sliced to the last 20
  (`care.ts:579`). `careTaskClaimedThisTick`/`careTaskClaimedThisDay` scan only that window
  (`care.ts:480-511`). With up to 16 task kinds across phases, a duplicate can fall outside the
  window and evade the guard. See `findings-and-fixes.md` F2.
- Absolute day/year stamps (`lastFedYearIndex`, `heatDamageApplied`, `serviceCreditPostedYearIndex`)
  are ordinals and do survive rollover.
