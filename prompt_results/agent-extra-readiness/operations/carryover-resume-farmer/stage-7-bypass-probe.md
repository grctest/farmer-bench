# Stage 7: Bypass probe

Can a generic cancel path or a night pass skip the resume decision?

**Verdict: Partially functional.** The generic cancel tool does skip the resume decision's parity, and the Night stale-cancel path duplicates the comparator.

| Trace field | Evidence |
|---|---|
| Tool/schema | `cancel_work_order` (`tools/registry/scheduler.ts:487-529`) |
| Registration/availability | tool action `cancel`, phase `M/A/E` |
| Handler | finds the order and calls `cancelWorkOrder(order, reason)` directly (`:517`) |
| Engine mutation | terminal cancel, bindings released (`work-orders.ts:834-846`) |
| Scheduler/Night caller | Night stale-cancel `pausedDays >= AUTO_CANCEL_PAUSED_DAYS` inline (`scheduler/index.ts:2150-2153`); overdue cancel (`:2204-2223`) |
| Persisted state/invariants | `cancel_work_order` restores transplant batches (`registry/scheduler.ts:518-521`) but does not book the sunk cost that `applyResumeCancel` would |
| Observation/alert | no `WEATHER_WINDOW_CLOSED` parity notice from the generic tool |
| Ledger/NAV | no `losses`/`cash` posting on generic cancel |
| Source symbol | `src/farmbench/tools/registry/scheduler.ts#cancel_work_order` |
| Evidence class | source-verified |

`activate_work_order` and `resume_work_order` do gate through `autoResumeDecision` (`:392`, `:1370`), and the Night resume plan uses it too. But the generic cancel is a separate terminal path: if the intent is that every paused-order exit shares cancel parity and sunk-cost booking, it is bypassable. If an agent override is intended, it should be documented. Recorded as FB-07-01 (Medium).

The Night stale-cancel comparison is behaviorally identical to `isPastAutoCancelThreshold` but is written inline (`>= AUTO_CANCEL_PAUSED_DAYS`), contradicting the doc's "single comparator shared by the night stale-cancel path and `autoResumeDecision`" (`lat.md/scheduler.md:69`); recorded as FB-07-03 (Low).
