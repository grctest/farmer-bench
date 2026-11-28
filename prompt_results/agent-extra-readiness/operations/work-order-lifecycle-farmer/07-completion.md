# 7. Completion settles exactly once

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/scheduler.md#Work orders` — `completeWorkOrder` closes the order; terminal orders are immutable.

## Evidence

- **source-verified** — `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder:1201-1206` checks 100% progress and calls `assertTransition(order,'complete')`; `ALLOWED.complete = []` (473) so a second completion throws rather than re-settling.
- **source-verified** — `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` stamps the idempotent commit bit first; re-committing a zone returns the identical state reference.

## What works

Completion is a single guarded path; replaying it cannot double-apply effects.

## What is broken / missing

No completion defect. The refusal on a second completion is a `TypeError` (stage 5 concern), but the immutability itself holds.

## Fix

None for this stage beyond the stage-5 error-class fix.
