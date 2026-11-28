# Orientation — pass order, review state, payroll inputs

**Audit lens:** night labour finance close farmer  
**Stage verdict:** Partial: order fixed but unobservable  
**Evidence:** source-verified, runtime-probed

## What the design promises

`lat.md/finance-night.md:3-7` says Night settlement is a fixed sequence and order is hash order; `lat.md/community-welfare.md#Owner work capacity:77-81` describes fail-closed critical review.

## What I checked against current source

- `CANONICAL_SYSTEM_ORDER` (`tick.ts:26`) fixes sixteen system slots; `createFinanceSystem:118-149` fixes finance pass order (source-verified).
- No read tool publishes the pass order; `get_task_queue`/`get_delegation_status` publish review state via `delegationView` (source-verified).
- Seed-1 no-op run has zero tasks, so no payroll input is exercised (runtime-probed).

## Verdict

Partial: order fixed but unobservable.

## Related findings

F3, F5
