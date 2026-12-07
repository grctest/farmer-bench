# Gate 7 — Recoverable at real cost

**Verdict: partial.**

Every remedy is reachable and charged, but the maintenance remedy charges a flat fee for a full restore, and repair idempotency is not wired.

| Field | Trace |
|---|---|
| Public tool/action and schema | `repair_machine`; `schedule_maintenance`; `manage_shop {open_job, order_parts, complete_job}`; `lay_up_machine` |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob`; `src/farmbench/engine/machinery.ts#applyIdempotentRepair` |
| Scheduler/Night caller | `runScheduledMaintenance`; `completeReadyRepairs` |
| Persisted state | condition gain, outOfService, readyTick, partsStatus, workshopJobId, lastRepairKey/lastRepairTick |
| Observation/alert | `REPAIR_COMPLETED`; shop ready alert |
| Recovery action | dealer vs yard repair, shop job, service, lay-up |
| Buyer/disposal gate | resale recomputed from the same condition write |
| Ledger/NAV settlement | `repairs` debit plus `inventory` credit for yard parts, `cash` credit |
| Exact source symbol | `src/farmbench/engine/machinery.ts#applyIdempotentRepair`, `#repairCompletionKey`, `#isRepairDuplicate` |
| Evidence class | source-verified |

## Findings

- **G7-1 (High)** Routine service restores 100 condition at a flat fee (see Gate 3).
- **G7-2 (Medium)** `applyIdempotentRepair`/`repairCompletionKey`/`isRepairDuplicate`
  are defined but have **no callers** outside `machinery.ts` (grep over
  `src/farmbench`). `repair_machine` guards only on
  `outOfService && readyTick > ticks` (`REPAIR_ALREADY_PENDING`), and
  `completeRepairJob` guards on `job.complete`. The shared replay-safe marker is
  therefore helper-only, contrary to the prompt's requirement that duplicate
  repair/replay cannot double-charge or double-heal.
- **G7-3 (Medium)** `completeReadyRepairs` clears `outOfService` when `readyTick`
  elapses without applying the shop job's condition gain; the gain is only
  applied when `completeRepairJob` is later called. A paid shop repair can return
  the machine to service with no repair applied, or apply the gain after the
  machine is already back in service.
