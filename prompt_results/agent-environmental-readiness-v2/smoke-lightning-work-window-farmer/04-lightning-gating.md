# Stage 4 - Lightning gating

**Contract:** does lightning probability actually close the window for harvest and crew safety?

**Result:** yes. The seeded lightning flag closes spray, harvest, outdoor and Night crew work with
`LIGHTNING_WINDOW`, and holds paused orders. The flag is a whole-day boolean with a fixed 2-hour
restart delay; there is no hourly window or published probability. No runtime probe was run.

## Source chain

- Draw: `bernoulli(LIGHTNING_BASE_PROBABILITY * (day in 120..260 ? 2 : 0.4), seed, 'weather.ops',
  day, coordinate, 0)` (`src/farmbench/engine/work-windows.ts:106-113`), with
  `LIGHTNING_BASE_PROBABILITY = 0.06` (`work-windows.ts:16`). `bernoulli` draws on the
  `weather.ops/bernoulli` stream (`src/farmbench/core/rng.ts:307-322`), independent of the smoke
  draw on `weather.ops`.
- Record: `lightningWindow` and `restartDelayHours: lightning ? 2 : 0`
  (`work-windows.ts:114-124`).
- Verdict: lightning outranks smoke and trafficability, producing `LIGHTNING_WINDOW` for spray
  (`work-windows.ts:234-259`), harvest (`:260-280`) and outdoor (`:281-301`).
- Booking/dispatch: the same `closedWindowBlock`/`workWindowGateForDispatch` paths as smoke hold a
  lightning-closed order (`field-work.ts:187-224`, `scheduler/index.ts:623-633`), and
  `autoResumeDecision` returns a `LIGHTNING_WINDOW` hold with `restartDelayHours`
  (`scheduler/carry-over.ts:695-736`).
- Night crew: `workWindowGateForOrder(state, 'night_work')` blocks Night labour
  (`labor-system.ts:589-592`).
- Storm advice: a paid storm weather signal at value >= 1 short-circuits order creation with
  `LIGHTNING_WINDOW` and `enablingTool: get_advice`
  (`src/farmbench/tools/registry-work-orders.ts:641-651`).
- Alert: `workwindow:lightning` (`work-windows.ts:400-408`), surfaced in observation.

## What works

- The flag is seeded, deterministic and independent of smoke; summer days are ~5x more likely than
  winter days.
- It closes every operation class, including Night crew work, and it cannot be overridden by the
  traffic override (only trafficability is overridable).
- Held orders carry the code, enabling tool and restart delay into the resume plan
  (`get_night_resume_plan`, `src/farmbench/tools/registry/scheduler.ts:1479-1499`).

## What is weak or missing

1. **Whole-day boolean.** A single draw closes the whole day, and `restartDelayHours` is a fixed 2 h
   regardless of storm intensity or time of day (`work-windows.ts:114-124`). A passing afternoon
   storm and an all-day front are indistinguishable to the agent.
2. **No probability or safe-hours read.** The tool read publishes neither the lightning flag nor any
   probability (P18-M2); the agent sees only a code after the Night cache.
3. **Alert has no expiry or source.** `workwindow:lightning` says crews must pause but gives no day,
   no event source and no expected clearing time (`work-windows.ts:400-408`).
4. **No lightning-specific safety settlement.** The gate is the only protection: there is no worker
   injury path if an agent finds another route to outdoor work (for example a tool that does not
   consult the gate). See `07-profit.md`.
5. The 2.4%/12% base rates are provisional; there is no calibration artifact.

## Fix

- Publish `lightningWindow`, a bounded probability band and the cached day in the tool read, and
  carry the storm cell's expected clearing time into `restartDelayHours` when available.
- Add the event/expiry to the alert data.
- Keep the boolean gate as the hard stop, but make the resume plan use the same restart delay it
  publishes.

## Regression scenarios

- **Positive:** a summer lightning day returns `LIGHTNING_WINDOW` for spray, harvest and outdoor, and the resume plan holds the order until `resumeAfterTick` computed from the restart delay.
- **Negative:** a non-lightning day reproduces today's codes (`OK` or smoke/trafficability) and the smoke draw is unchanged (independent stream).
