# Step 3: reassignment

Docs: `lat.md/machinery-labor.md`, `lat.md/scheduler.md`,
`lat.md/tool-plumbing.md`, `lat.md/community-welfare.md`. Source:
`src/farmbench/tools/registry/delegation.ts`,
`src/farmbench/engine/delegation.ts`,
`src/farmbench/engine/scheduler/index.ts`,
`src/farmbench/tools/registry/labor.ts`.

## Attempt A: assign the queued order to the ill hand

- `delegate_work_order` (`registry/delegation.ts:276-323`) calls
  `delegateWorkOrder` (`delegation.ts:686-779`).
- The engine rejects with `OPERATOR_EXHAUSTED` when
  `worker.fatigue >= 90 || worker.injury !== undefined ||
  worker.illness !== undefined` (`delegation.ts:715-721`).
- The tool returns the **original** `state` on failure
  (`registry/delegation.ts:311-322`), so the order keeps its prior operator
  and status.
- Classification: **guarded** for the mutation; the remedy hint is
  misleading (see findings).

## Attempt B: assign to another qualified hand

- The same tool with a different `workerId` checks manager authority, spend
  authority, and `operatorQualifiedForOperation` (`delegation.ts:722-737`);
  on success it sets `operatorId` and queues a proposed order
  (`:738-758`), appending an operations-log entry once.
- Classification: **guarded** (single rebinding, no duplicate order).

## Attempt C: the hand falls ill after binding

- At dispatch, `operatorQualifiedForOperation` re-checks
  `workerAvailable` (`scheduler/index.ts:316-330`), so the binding is
  revoked. If another qualified operator exists the scheduler rebinds and
  emits `WORK_ORDER_REASSIGNED` (`scheduler/index.ts:1378-1392`); otherwise
  the order stays queued with `CAPACITY_SHORTFALL` (`:1352-1376`).
- Classification: **guarded** (no lost or duplicated order).

## Attempt D: a sick foreman supervises

- `assign_report` checks `supervisorAvailable` and returns
  `MANAGER_EXHAUSTED` (`delegation.ts:197-202`), and `verify_task` does the
  same (`:246-252`).
- `delegateWorkOrder` checks only `canSupervise`, not
  `supervisorAvailable` (`delegation.ts:697-699`), so an ill foreman can
  still supervise a delegation.
- Classification: **partially guarded**.
