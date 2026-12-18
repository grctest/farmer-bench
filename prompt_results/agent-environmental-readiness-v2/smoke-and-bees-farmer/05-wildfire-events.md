# Stage 5 - Wildfire events

## What works (source-verified)

- `wildfire_smoke` is a catalog event (annual probability 0.12, duration 6
  ticks, affected systems weather/agronomy/apiary/livestock;
  `src/farmbench/catalog/data/events/events.json` lines 320-327).
  `createEventSystem` rolls and records it, and its lifecycle is visible in
  event state (`src/farmbench/engine/events.ts` lines 950-1075).
- While the event is triggered or active, the work-window smoke index is raised
  to `WILDFIRE_SMOKE_INDEX` (80): at trigger in `createEventSystem`
  (`events.ts` lines 1003-1018), at Night in `advanceWorkWindowNight`
  (`work-windows.ts` lines 166-178), in `assessWorkWindow` when callers pass
  events (`work-windows.ts` lines 203-212) and in the scheduler
  (`scheduler/index.ts` lines 570-584).
- The apiary tick falls back to the active event when the work-window seam is
  absent (`bees.ts` lines 1122-1126), so the event reaches bee forage and taint
  in every configuration.

## Gaps for an agent

- **The event notice points at a tool that cannot show smoke.** The enabling
  tool is the first mapped affected system, `weather` -> `get_weather_forecast`
  (`events.ts` lines 102-121), but that tool has no smoke field
  (`registry/observe.ts` lines 500-621). An agent following the watch notice
  cannot see what the event will do.
- **The apiary gets no notice from the event.** The event's apiary effect is
  only the index; a 6-tick event at 80 adds about 3.6% taint (six ticks x 0.6
  per tick at index 80, from `smokeHoneyTaintRisk(80, 1/4)`), well below the
  55% apiary alert threshold (`bees.ts` lines 896-904), so the apiary never
  surfaces it.
- **The index is fixed, not severity-scaled.** Every wildfire is 80 regardless
  of catalog severity or duration (`events.ts` line 738; duplicated at
  `work-windows.ts` line 20 and `bees.ts` line 1125).
- The daily uniform smoke draw dominates the event: with a mean index of 50,
  the 6-tick event is a small perturbation except for the work-window
  closure it forces.

## Verdict

**Functional but thin.** Wildfire smoke fires, is visible and connects to the
apiary through the smoke index, but the signal is fixed, barely moves the honey
outcome, and is signposted to the wrong tool.
