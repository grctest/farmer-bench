# 7. Completion

**Question:** does `completeWorkOrder` settle exactly once and fix the order as terminal?

## What the docs promise

- `lat.md/scheduler.md#Work orders` — "`completeWorkOrder` closes it."
- `lat.md/crop-operations.md` and `lat.md/scheduler.md#Coverage and zones` — completion triggers the field-effect settlement hooks and `ZONE_COMPLETE`.
- `lat.md/invariants.md` — completion invariants (e.g. a completed fertilizer order must have a valid application tick).

## What the code does

- `completeWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1565`):
  1. throws `TypeError` if `progressPct < 100` (L1566-1568);
  2. returns the **same object reference** if already `complete` (L1569) — idempotent by design;
  3. calls `assertTransition(order, 'complete')` (L1570) so only `active → complete` is legal;
  4. releases both bindings via `withReleasedBindings` and stamps `lastMachineId` (L1571-1574).
- `advanceWorkOrder` calls `completeWorkOrder` automatically when coverage completes (`work-orders.ts:1218`, `1364`).
- The scheduler only advances `status === 'active'` orders (`scheduler/index.ts:746`), records `WORK_ORDER_COMPLETE` and calls `recordCompletedWorkOrder` (once per order/action, `operations-log.ts:157`), then `applyFieldOperationCompletion` / `applyCropWorkOrderCompletion` for the `progressed` orders (`scheduler/index.ts:2556-2700`). A completed order is never in a later tick's active set, so settlement cannot repeat.
- Other `completeWorkOrder` callers: `herd-work.ts:459` (sets `progressPct: 100` first), `registry/scheduler.ts` `verify_field` (after `advanceWorkOrder`).
- Two paths bypass it and write `status: 'complete'` directly: `createWinteriseIrrigationWorkOrder` (`registry-work-orders.ts:2751`, from `proposed`) and `harvestFishPond` (`animal-enterprises.ts:1448`, from `active`, leaving bindings set). See F-01 and F-08.

## Runtime evidence (`probes/probe-settlement.seed1.ts`, `probe-lifecycle.seed1.ts`)

- One `end_phase` after activation moved the till order to `status: "complete"`, `progressPct: 100`, `lastProgressHours ≈ 4.997`, with `machineId: null`, `operatorId: null`.
- Completion changed state (`stateChanged: true`) and emitted `WORK_ORDER_COMPLETE`; a depth-calibration notice was also attached.
- After four further phase transitions (`afternoon`, `evening`, `reflection→end_day`, `morning`) the serialized order was byte-identical (`orderIdentical: true`), so settlement did not repeat.
- Property tests `tests/unit/engine/work-order-lifecycle-property.test.ts` pass: "reservations are released exactly once over generated command streams" and "tick effect streams release each completion once and never over-subscribe trucks".
- `tests/unit/engine/work-orders.test.ts` passes: "completion is idempotent but cannot override failure".

## Verdict

**Yes — completion settles exactly once and fixes the order as terminal on the scheduler path**, with the documented binding release and idempotency. Two non-scheduler completion writers skip `completeWorkOrder` (F-01 winterise, F-08 fish harvest), so "single settlement path" is true for the field-work path but not yet for the whole engine.

## Fixes

- Route winterise and fish-harvest completion through `completeWorkOrder` (+ `recordCompletedWorkOrder`) — F-01, F-08.

