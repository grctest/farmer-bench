# Stage 1 - Orientation

## What works (source-verified)

- `get_apiary_quality` publishes colony state, honey grade and `smokeTaintPct` on the storage quality, plus forage and winter-risk evidence.
- Observation alerts surface apiary dearth/water notices, and the work-window tool reports today's smoke index and verdicts (`manage_work_windows read`).
- The wildfire smoke event is visible in the event list and raises the cached work-window index via `WILDFIRE_SMOKE_INDEX` (`events.ts`).
- Daily weather and forecast are available.

## Gaps for an agent

- `get_apiary_quality` reports `smokeTaintPct` but neither the smoke index nor the work-window restriction, so the agent cannot connect air quality to the taint (Medium - the prompt's caveat).
- No apiary-specific smoke alert names `manage_bees`/`manage_work_windows` as the response.

## Verdict

**Exposed and functional** for state, weak on the causal display.
