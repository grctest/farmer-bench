# Gate 7 — Recoverable at real cost

**Verdict: partial.**

Every remedy is reachable and charged, but shop repair completion can be pre-empted by the machinery ready-tick pass.

| Field | Trace |
|---|---|
| Public tool/action and schema | `repair_machine`, `manage_shop`, clean, treat, dry, replant, cull |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `shop.ts#openRepairJob` (charges quote, sets `readyTick`), `#completeRepairJob` (applies gain); `machinery-system.ts#completeReadyRepairs` (clears `outOfService` at ready tick) |
| Scheduler/Night caller | machinery Night pass |
| Persisted state | cash debited at open; condition gain applied only at complete |
| Observation/alert | `REPAIR_COMPLETED` |
| Recovery action | `manage_shop complete_job` |
| Buyer/disposal gate | resale at the persisted condition |
| Ledger/NAV settlement | quote paid once at open |
| Exact source symbol | `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` |
| Evidence class | source-verified |

## Finding R7-1 (Medium)

`openRepairJob` debits cash and sets `outOfService`+`readyTick`; the Night
`completeReadyRepairs` clears `outOfService` when the tick elapses without
applying `job.conditionGain`. If the agent never calls `completeRepairJob`, the
paid repair yields no condition gain, and if it calls it later the gain lands on
an already-active machine. Fix: have `completeReadyRepairs` apply and mark the
open shop job (idempotently), or skip machines whose `workshopJobId` is an
incomplete shop job.

## Finding R7-2 (Low)

A legal rinsate disposal (`disposeRinsate`) clears the machine's active residue
but leaves `contaminationByMachine`/`contaminationByField`, while `cleanSprayer`
clears them. A second paid clean is needed to clear the efficacy debit. This may
be intended residual damage, but the two recovery paths clear different layers
without disclosure. Fix: document the layering or expose the remaining debit in
the disposal result.

## Finding R7-3 (Low)

`chargeWasteDuty` posts `utilities`/`cash` on every call with no once-key;
exactly-once depends on caller dedupe not visible in this function. Fix: accept
and stamp an idempotency key.
