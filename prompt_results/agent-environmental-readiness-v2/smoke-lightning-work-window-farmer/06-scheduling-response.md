# Stage 6 - Scheduling response

## What works (source-verified)

- `src/farmbench/engine/scheduler/carry-over.ts#ResumeConditions` is a closed
  set: `min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`,
  `smoke_index_max`, `lightning_clear` (`carry-over.ts:125-132`), validated at
  `:144-198` and re-evaluated by `autoResumeDecision` (`:638-743`).
- `autoResumeDecision` holds a paused order on a non-OK window code with the
  canonical code, enabling tool and restart delay (`carry-over.ts:671-691`);
  the scheduler resume loops pass the per-order gate
  (`scheduler/index.ts:1821-1844`, `:1923-1946`).
- `workWindowGateForOrder`/`workWindowOperationForOrder` connect orders to the
  gate (`work-windows.ts:331-354`), used by `registry-work-orders.ts:1058-1074`
  at creation and by the resume paths.
- The manual tools exist: pause, resume, activate, cancel, reorder, and
  `get_night_resume_plan` publishes the plan, gate and alerts
  (`registry/scheduler.ts:1176-1522`). Paused orders stay visible in the work
  order desk.

## Gaps for an agent

- **The gate does not cover queued dispatch, active execution or activation of
  a proposed order** (H1, High). A paused order is held, but the same order
  once queued or active is not; `activateOperationWorkOrder` has no window
  check (`registry-work-order-activation.ts:132`), and the queued loop
  (`scheduler/index.ts:1236-1262`) reserves and activates without one.
- The manual `resume_work_order`/`activate_work_order` context gates on the
  *outdoor* verdict, not the order's own operation, and passes no
  trafficability (`registry/scheduler.ts:1545-1568`).
- `resumeAfterTick` is not honoured by the manual resume path (P1, Partially
  resolved).
- `set_resume_conditions` accepts `smoke_index_max`/`lightning_clear` but its
  description lists only the four agronomic gates
  (`registry/scheduler.ts:1255`), so an agent is unlikely to discover them.
- Crew chores (`assign_task`) are not gated at all, and a closed window zeroes
  the night exposure charge instead of raising it (M6, Medium).
- `workWindowOperationForOrder` maps every non-spray/harvest operation -
  including milking, haul, transport and construct - to `outdoor` (L6, Low).

## Verdict

**Reachable and functional for paused orders; incomplete enforcement.** The
resume state machine honours smoke/lightning/trafficability with an actionable
reason, but the window is not a property of the whole work lifecycle.
