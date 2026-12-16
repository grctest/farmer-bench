# Stage 2 — Freezing detection

Question: is the cold season actually detected and signalled in time?

## What works

- **source-verified** `src/farmbench/engine/machinery.ts#isFreezingSeason(day,
  temperatureC?)` is the shared predicate: it uses a seasonal day window and, when a
  temperature is supplied, the live (field) temperature, so a cold snap outside the nominal
  window still counts. The machinery Night pass calls it with the resolved work weather
  (`machinery-system.ts:368`), and calibration advisories use the published cold-snap
  window constants.
- **source-verified** `workWindowForDay` and the machinery system read the same seeded
  weather, so the freeze signal is not re-drawn.

## Gaps

- The exact day window is an engine constant with no agent-facing readout; `get_observation`
  does not publish "freezing season starts on day N", so the agent cannot plan winter diesel
  or lay-up before the first freeze.
- `isFreezingSeason(day)` without a temperature is used by lay-up/maintenance paths
  (`machinery-system.ts:2426`, `:2430`), while the wear path passes temperature; two
  callers can disagree on whether today is freezing.

## Fix

- Publish the freezing window and today's verdict on the observation (`season` slice), and
  have every caller pass the same resolved temperature.
