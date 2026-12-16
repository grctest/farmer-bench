# Stage 2 — Deadline

Question: is the freeze threshold known early enough to act, and signalled?

## What works

- **source-verified** `src/farmbench/engine/machinery.ts#isFreezingSeason(day, temperatureC?)`
  is the shared signal, and `machinery-system.ts:2426` gates the lay-up pass on it.
- **source-verified** the cold-snap window constants are used by calibration advisories, and
  `winterisationDue` reports an unwinterised machine on a cold snap (lat.md
  `machinery-labor#Shop, parts and preventive maintenance`).

## Gaps

- The lay-up deadline is only the first freezing night; there is no observation alert days
  ahead ("freeze in N days; M machines exposed"). The `NOT_REQUESTED` notice is inside the
  freezing branch, so it can only fire after the freeze.
- The pass runs on every freezing night, not once, so "deadline" is not a single event.

## Fix

- Emit a `WINTER_LAYUP_DUE` alert from the observation tail when the freezing window is within
  the 60-day named-deadline horizon, with `lay_up_machine` as the enabling tool.
