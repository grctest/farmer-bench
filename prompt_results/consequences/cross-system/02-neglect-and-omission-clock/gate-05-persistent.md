# Gate 5 — Persistent

**Verdict: Partially functional (source-verified).**

Ages, service hours, missed sessions and debt survive their boundaries, but the exactly-once
care guard is backed by a bounded log.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `husbandry_task` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | `care.ts#recordCareTask` appends and slices `recentTasks` |
| Scheduler / Night caller | `tick.ts#runTick` |
| Persisted state | `HerdCareState.recentTasks`, `MachineState.hours`/`odometer`, `missedMilkings` |
| Observation / alert | `namedDeadlines` |
| Recovery action | chore/service |
| Buyer / disposal gate | `livestockSaleGate` |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/care.ts#MAX_CARE_TASK_RECORDS` |
| Evidence class | source-verified |

## Notes
- `MAX_CARE_TASK_RECORDS = 20` and the slice at `care.ts:579` mean the claim guards at `:480-511` only
  see the last 20 records. See `findings-and-fixes.md` F1.
- Service hours and odometer are persistent machine fields; repair does not rewind them (see gate 7).
- `missedMilkings` is a herd counter that survives phase/tick/year because it is written on `HerdState`.
