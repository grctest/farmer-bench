# 04 - Delegation without hidden execution

## Intent (docs)

- `lat.md/scheduler.md#Supervisor hierarchy`: `delegate_work_order` hands a queued order to
  a qualified hired hand through a delegated-hand preference; activation honours it, the
  scheduler still owns progress, fuel and wear, and auto-dispatch prefers the delegated
  hand while free and qualified.
- `lat.md/scheduler.md#Capacity`: dispatch is capacity-bounded after reserves.

## Source truth

`src/farmbench/engine/delegation.ts#delegateWorkOrder` (lines 823-916):

1. requires the manager to be a supervising foreman/owner (`MANAGER_NOT_FOREMAN`);
2. requires the order to exist and be `queued`/`proposed`;
3. requires an employed worker;
4. refuses a fatigued, injured or ill hand (`OPERATOR_EXHAUSTED`);
5. blocks foremen from spray/harvest orders (`FOREMAN_NOT_AUTHORISED`);
6. enforces manager and worker spend authority (`APPROVAL_REQUIRED`);
7. runs the caller's qualification predicate (`OPERATOR_NOT_QUALIFIED`) - the tool passes
   `operatorQualifiedForOperation`, which includes `workerAvailable`, the daily shift cap,
   specialty/certification and spray-duty conflict checks;
8. only then sets `operatorId` (and queues a proposed order), appends a notice and one
   operations-log entry.

It does not advance the order, post fuel/wear, or complete field work. Progress remains in
the scheduler tick, which re-checks the bound hand every tick and pauses on exhaustion,
injury or illness (`lat.md/scheduler.md#Carry-over and resume`).

## Assessment

Pass. Delegation changes who is preferred, not what has happened: no field effect, cash or
inventory moves at delegation time, and the scheduler's own capacity and qualification
gates still run. A foreman cannot delegate spray or harvest.
