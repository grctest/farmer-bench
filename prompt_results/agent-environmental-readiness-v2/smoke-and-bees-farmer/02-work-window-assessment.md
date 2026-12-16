# Stage 2 - Work-window assessment

## What works (source-verified)

- `workWindowForDay` draws a seeded smoke index 0-100 (uniform on `weather.ops`) and a lightning flag; `assessWorkWindow` closes spray/harvest/outdoor at `SMOKE_RESTRICT_INDEX` (55) and marks 35-54 marginal, with canonical codes and enabling tools. An active `wildfire_smoke` event raises the index to `WILDFIRE_SMOKE_INDEX`.
- The index is cached for the upcoming day at Night (`advanceWorkWindowNight`) and read by labour/order gates.

## Gaps for an agent

- The smoke draw is a uniform random number, not a smoke model, so a smoke restriction is unrelated to drought, wind or fire unless an event is active (see the work-window audit M1) (Medium).
- The work window has no apiary-specific verdict; the agent must infer that a smoke-closed day matters to bees (Low).

## Verdict

**Functional**: smoke does flag restricted days.
