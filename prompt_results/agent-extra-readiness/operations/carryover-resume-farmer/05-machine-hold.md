# Stage 5 — Machine hold: is `MACHINE_HOLD_DAYS` honored before a held order can resume?

**Verdict: enforced, but its published countdown is one day early.**

## Design intent

`lat.md/scheduler.md#Carry-over and resume`: `MACHINE_HOLD_DAYS` is 5; the Night pass "cancels
paused orders past the age cap and releases idle operators and stale machines" (line 63); a
manual resume rebinds the operator. `lat.md/machinery-labor.md#Machinery wear` documents that
repair completion resumes exactly the paused operator-held orders stamped on the job.

## What works (source-verified)

- `carry-over.ts#MACHINE_HOLD_DAYS = 5` (87); `isStale` (388–397) returns true only for a paused
  order with `pausedDays(...) > 5`. `releaseStaleMachine` (405–417) removes `machineId` and sets
  `stale: true` only when `isStale`.
- Live callers:
  - Night: `scheduler/index.ts#createSchedulerSystem` line 2374 calls `releaseStaleMachine` on
    every paused order before the overdue pass and resume plan.
  - Dispatch: `scheduler/index.ts#resumeWeatherPausedOrders` (1734–1764) finds stale paused
    weather/zone orders with `machineId === null` and calls `reassignStaleMachine` (1756) after
    a `machineCapabilityVerdict` check, so a released machine is only re-bound to a compatible
    free unit; the main resume loop skips orders with `machineId === null` (1781–1783).
- Machine breakdown/grounded pauses call `pauseWorkOrder(order, 'operator', ...)`
  (machinery-system.ts:533–593, scheduler/index.ts:1029–1062), which keeps both bindings until
  the hold/release path or repair completion acts.
- `tests/unit/engine/paused-order-carryover.test.ts:75–76,90–104` pins the boundary: at
  `pausedDay + 5` the order is not stale; at `+6` it is and loses its machine (read only).

## What is broken or missing

- **F6 (medium):** `observe.ts#carryoverObservation` (3766–3769) reports
  `machineHoldRemainingDays = max(0, 5 - age)`, which is 0 at age 5. The actual release is at
  age 6 (Night), so the agent sees "0 remaining" while the machine is still held.
- **F2 (high):** a repair can free/resume an operator-paused order before the hold has any
  bearing, bypassing the machine-rebind gate entirely; the repair completion path checks only
  `machineId !== null`, not `isStale` or `autoResumeDecision`.
- `reassignStaleMachine` (carry-over.ts:423–442) throws a bare `TypeError` for a non-paused order;
  its only caller filters to paused statuses, so the throw is unreachable in production (the
  prior harness-error finding is resolved).

## How to fix

- Align `carryoverObservation`'s countdown with `isStale` (release at `MACHINE_HOLD_DAYS + 1`) or
  add `releaseAfterDays` to the observation type.
- Route repair-completion resumes through the same decision/rebind path (F2).

## Evidence labels

source-verified; committed-artifact for the boundary test (not executed); no runtime probe.
