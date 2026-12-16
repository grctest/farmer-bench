# Stage 6 — Recovery

Question: does the system work again after repair, or stay broken for the season?

## What works

- **source-verified** `pipeBurstIrrigationGate` refuses irrigation with `PIPE_BURST_IRRIGATION_CODE`
  while a burst is active, and `burstActive(field, clock)` compares the absolute day to
  `burstUntilDay`, so the lock expires after `BURST_REPAIR_WINDOW_DAYS` (21) even without a repair.
- **source-verified** `repair_burst_pipe` clears the stamp and cost marker immediately, restoring irrigation before the window expires.
- **source-verified** the repair is a priced action settled from the same `burstPipeOutcome` authority as the burst.

## Gaps

- The 21-day window is a hard lock with no partial restoration; a repaired field and an expired field look the same afterwards, and the expired one was never charged the repair.
- Nothing tells the agent the burst is over except a successful irrigation attempt or a field read.

## Fix

- Publish `burstActive`/`irrigationLocked` and `burstUntilDay` in field status (already partly in observe-views line 2930) and emit a `BURST_CLEARED` notice on expiry or repair.
