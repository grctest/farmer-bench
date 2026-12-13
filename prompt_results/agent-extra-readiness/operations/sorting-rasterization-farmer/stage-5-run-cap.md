# Stage 5 - Run cap

Pushing encoded runs past `WORK_ORDER_MASK_RUN_CAP` (512): does `onNote` receive `WORK_ORDER_MASK_FALLBACK_NOTE` and does progress fall back to permille bands?

## What works

- `WORK_ORDER_MASK_RUN_CAP = 512` (`src/farmbench/engine/scheduler/work-orders.ts:890`) and `WORK_ORDER_MASK_FALLBACK_NOTE` are exported (`:900`).
- In `advanceWorkOrder`, after encoding the mask, `if (encoded.length > WORK_ORDER_MASK_RUN_CAP) { noteMaskFallback(order.id, `${encoded.length} runs over cap`, onNote); doneRuns = permilleBandsForProgress(zones, zoneProgress); } else { doneRuns = encoded; }` (`:1279-1285`). Exactly 512 runs keep the mask; 513 fall back.
- `noteMaskFallback` calls the caller-supplied `onNote` sink (`:905-915`); the engine does no global I/O.
- **The sink is wired in the live path**: the scheduler dispatch passes an `onNote` that pushes an `emit` effect with code `WORK_ORDER_MASK_FALLBACK` (`src/farmbench/engine/scheduler/index.ts:1108-1125`), which becomes an agent-visible notice. The comment records that before this wiring only tests passed a sink.
- Progress math is unchanged on the fallback: `doneAcres`/`zoneProgress`/`progressPct` are computed from acres, not from runs (`:1300`), so the permille bands are a lossy *encoding*, not a lossy progress model.
- `permilleBandsForProgress` (`:1110-1119`) emits one band per zone with `c1 = round(zoneProgress)` and drops zero-progress zones.

## What is broken or missing

- **`FB-05-03` (Low): the fallback is not durably recorded per order.** The `emit` effect becomes a notice (subject to the bounded notice slice and possible repeats every advance), while the order keeps no field saying "mask fell back because of the run cap". `WorkOrderObservation` omits `coverage` entirely (`src/farmbench/engine/observe.ts:1651-1680`), so the agent must read raw `get_work_orders` and infer from permille-shaped runs.
- The note is emitted on every over-cap advance, so a long-running order can flood notices.

## How to fix

- Persist `coverage.maskMode: 'cell' | 'permille'` plus `maskFallbackReason` on the order inside `advanceWorkOrder`, expose it in the observation, and emit the notice only on the first transition (dedupe by order id + reason).

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:888-915,1110-1119,1279-1300`; `src/farmbench/engine/scheduler/index.ts:1108-1125`; `src/farmbench/engine/observe.ts:1651-1680`.
- `lat.md/scheduler.md#Coverage encoding and zone commits`; `lat.md/scheduler.md#Coverage and zones`.
- Test intent (read, not run): `tests/unit/engine/work-orders-zones.test.ts:672`, `tests/unit/engine/p2-capacity-night-controls.test.ts:646`.
- Runtime: not re-probed.
