# Stage 4 - Lightning gating

Does lightning probability actually close the window for harvest and crew
safety?

## What works

- `LIGHTNING_BASE_PROBABILITY` is 0.06, doubled on days 120-260 and cut to 0.4x
  otherwise (`src/farmbench/engine/work-windows.ts:16`, `:106-113`), so summer
  is materially riskier than winter.
- A lightning day sets `lightningWindow: true` and `restartDelayHours: 2`
  (`src/farmbench/engine/work-windows.ts:119`).
- All three verdicts close with `LIGHTNING_WINDOW` when lightning is set
  (`src/farmbench/engine/work-windows.ts:221-234`, `:251-257`).
- Night crew work is separately gated: `createLaborSystem` computes
  `workWindowGateForOrder(state, 'night_work')` and only allows wage settlement
  when the gate is `OK` (`src/farmbench/engine/labor-system.ts:543-547`).

## What is broken or missing

- Lightning is independent of the weather draw: it does not consult
  precipitation, storm events or `convectiveCellIntensity`, so it can "close"
  a bone-dry day. Conversely, a real thunderstorm day can be open.
- `restartDelayHours` is a fixed 2 hours; there is no growing margin for the
  "30 minutes after last thunder" convention and no per-event severity.
- A lightning closure blocks harvest and outdoor work even when no storm event
  is present, so the cost is paid on ~12% of summer days at random.

## Fix

- Condition the Bernoulli on the day's convective/storm state (for example
  scale by `convectiveCellIntensity` or require `precipMm > 0` or an active
  storm event).
- Expose `restartDelayHours` in `workWindowAlerts` so the agent knows the hold
  length without reading state.
