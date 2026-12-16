# Stage 4 - Lightning gating

## What works (source-verified)

- `LIGHTNING_BASE_PROBABILITY = 0.06` doubled on summer days 120-260 and cut to
  0.4x otherwise, drawn with `bernoulli` on `weather.ops`. A lightning day closes
  all three windows (`LIGHTNING_WINDOW`) and sets `restartDelayHours: 2`.
- Harvest is assessed separately from spray, and both respect lightning.
- The restart delay is published so the agent can plan the re-entry.

## Gaps for an agent

- Lightning is a day-long boolean: a single strike closes the whole day for all outdoor work, with no per-phase or per-hour intensity and no distance to the storm (Medium). A 12% summer chance is also the entire storm model - no link to precipitation, convective cell intensity or the day's weather.
- The 2-hour restart delay is stored but not enforced in the scheduler (no code consumes `restartDelayHours` except the readout) (Low). Let me flag as check-needed; the doc says `workWindowGate` returns the cached day and restart delay so work-order owners can refuse with an actionable reason - so partially consumed.

## Verdict

**Functional**: lightning closes the window and the agent is told why.
