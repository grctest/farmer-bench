# Stage 4 - Run-cap boundary

## Constant and live chain

`WORK_ORDER_MASK_RUN_CAP = 512` (`src/farmbench/engine/scheduler/work-orders.ts:890`).

- `advanceWorkOrder` encodes the mask (`encodeMaskRuns`, `:1279`) and compares `encoded.length > WORK_ORDER_MASK_RUN_CAP` (`:1280`).
- On overflow: `noteMaskFallback(order.id, '<N> runs over cap', onNote)` and `doneRuns = permilleBandsForProgress(zones, zoneProgress)` (`:1281-1282`).
- `noteMaskFallback` prefixes `WORK_ORDER_MASK_FALLBACK_NOTE` and appends the order id and reason (`:908-914`).
- The live `onNote` sink is the scheduler's dispatch loop (`src/farmbench/engine/scheduler/index.ts:1108-1122`), which turns each note into `{ type: 'emit', code: 'WORK_ORDER_MASK_FALLBACK', message }`; `applyEffect` turns that into a `NoticeState` (`src/farmbench/engine/effects.ts:165-184`), which reaches the observation's notices.

## Is the fallback logged?

Yes - the note is emitted as a real notice, not dropped. The doc comment at `index.ts:1110-1112` explicitly says this wiring exists because otherwise the fallback would be invisible (only tests passed the sink).

## What works

The run cap is a hard switch to the permille-band representation, with a deterministic note and no change to `doneAcres`/`progressPct` settlement math (`work-orders.ts:1300-1318`).

## What is missing

- The notice text does not name the cap kind in the constant itself; the reason suffix `N runs over cap` is the only discriminator (finding F3).
- The run count is not exposed on the order afterwards - once the notice ages out of the capped notice list, the agent has no way to tell the order is on the permille path.
