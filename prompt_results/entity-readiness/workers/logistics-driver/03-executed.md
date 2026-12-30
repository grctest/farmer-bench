# 03 — Executed

Gate: dispatcher validation/normalization/idempotency route to the real handler;
synchronous actions mutate state; work orders bind qualified resources or queue
with an actionable path; scheduler/Night actually run.

## Trace

- `haul_load` (registry/logistics.ts) validates field, lot, unit, quantity,
  haul reservation, crop-share reservation, booking, cash; calls
  `createOperationWorkOrder` then `activateOperationWorkOrder`; posts freight
  once with `postLedgerEntry`; returns `activationCode` and `activationArgs`.
  A failed activation returns before the ledger post with the booking unconsumed.
- `activateOperationWorkOrder` enforces skill/specialty, PPE, CDL/roadside,
  spring-frost axle, and `haulComplianceVerdict` (GVW/payload); failure returns
  the gate code without charging freight.
- `src/farmbench/engine/scheduler/index.ts#runTick` re-checks
  `operatorQualifiedForOperation` every tick, rolls no-show
  (`rollTaskAttendance` → `no_show` pauses with `operator_no_show`), and records
  operator hours (`recordOperatorHoursWorked`).
- `src/farmbench/engine/labor-system.ts#createLaborSystem` (system `labor`) runs
  each interactive tick and at Night: `updateWorkerDay`, `settleWorkerPay`,
  `rollInjury`, `runNightDomainPasses`, and the payroll late/comp settlement.
- `crop-haul.ts#applyHaulWorkOrder` (completion hook, idempotent by
  `haulReceiptLotId`) debits the handling fee and moves the lot into the
  elevator receiving structure.

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Dispatcher validation/idempotency | `tools/registry/logistics.ts`, `settle_elevator` `ALREADY_SETTLED` | source-verified | Pass |
| Activation gate path | `registry-work-order-activation.ts` | source-verified | Pass |
| Scheduler tick re-check | `scheduler/index.ts#runTick` | source-verified | Pass |
| Night labor system | `labor-system.ts#createLaborSystem` | source-verified | Pass |
| Haul completion idempotency | `crop-haul.ts#applyHaulWorkOrder` | source-verified | Pass |
| Queue-bounded settlement | `elevatorQueueThroughput`, `DELIVERY_DEFERRED` | source-verified | Pass |
| Weight gates enforce per-crop truth | `DEFAULT_BUSHEL_WEIGHT_LB` everywhere | source-verified | **Fail — LOG-01** |
| Rejection names a real enabling tool | `reduce_bushels`/`reschedule` not registered | source-verified | **Fail — LOG-03** |

**Gate result: Executed (with weight-truth and enabling-tool defects, LOG-01/03).**
