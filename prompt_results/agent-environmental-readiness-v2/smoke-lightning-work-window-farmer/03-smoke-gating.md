# Stage 3 - Smoke gating

## What works (source-verified)

- `SMOKE_RESTRICT_INDEX = 55` is the closure threshold and 35 the marginal one
  (`assessWorkWindow`): `closed` at >=55, `marginal` at >=35, else `open`, with
  `smoke:<index>` reasons.
- A closed window sets the spray code `SMOKE_RESTRICTED` and the spray status to
  `closed`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`
  refuses a closed spray or harvest window with `WORK_WINDOW_CLOSED` and an
  enabling tool.
- A `wildfire_smoke` catalog event raises the index to the event's work index, so
  a smoke event really blocks.
- Work orders can carry `smoke_index_max` as a resume condition
  (`scheduler/carry-over.ts#ResumeConditions`).

## Gaps for an agent

- The index is hidden until it closes the window; the marginal band (35-54)
  produces only a reason string, with no warning alert at marginal in
  `workWindowAlerts` (it alerts only at >=55 - check: line 390). An agent can
  spray in a marginal window with no signal (Low).
- No link between the smoke index and the day's wind direction means a smoke
  event blocks all fields equally, even upwind ones (Low).

## Verdict

**Reachable and functional**: smoke really blocks outdoor work.
