# Stage 6 - Scheduling response

## What works (source-verified)

- The scheduler's carry-over state machine honours window resume conditions:
  `src/farmbench/engine/scheduler/carry-over.ts#ResumeConditions` is a closed set
  (`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`,
  `smoke_index_max`, `lightning_clear`), and `autoResumeDecision` re-validates
  them (a closed window cancels, weather holds keep the order).
- `workWindowOperationForOrder` maps an order to spray/harvest/outdoor, and
  `workWindowGateForOrder` returns the cached day and restart delay so owners can
  refuse with an actionable reason (used by `registry-work-orders.ts` and
  `carry-over.ts` per the prompt's changed files).
- Paused orders keep their machine hold and are visible in the work-order desk.

## Gaps for an agent

- Resume conditions are caller-selected when the order is created; the agent
  must know to add `smoke_index_max`/`lightning_clear`, and nothing suggests it
  (Low).
- An order blocked by the window is paused, not queued with an ETA; the agent
  must re-activate after the window reopens (design fact, but costly in rounds).

## Verdict

**Reachable and functional**: blocked work is rescheduled and settles on reopen.
