# Stage 2 — Deadline

Question: is the close-out window tracked and enforced?

## What works

- **source-verified** `src/farmbench/engine/water-rights.ts#WINTERISATION_DEADLINE_DAY` is 280,
  and `winterisationStatus({winterisedYearIndex, winterisedDay, yearIndex, day})` returns
  `winterised` only when the stamp is from the current year and on/before today, `overdue`
  when not winterised and `day > 280`, and `dueDay`.
- **source-verified** the status is enforced at the Night burst gate
  (`agronomy-field-weather.ts:249-298`), not only displayed.
- **source-verified** the pre-deadline close-out cost is priced (6,000c per lat.md
  `land-water#Irrigation hazards and frost`) and stays below the 65,000c burst cost.

## Gaps

- There is no observation alert before the deadline; the agent sees an overdue state only after day 280.
- The deadline is a fixed run day, not tied to an actual freeze forecast, so a cold snap on day 200 cannot burst an unwinterised system (the `overdue` term is required).

## Fix

- Emit a `WINTERISATION_DUE` alert from day 270 with `winterise_irrigation` as the enabling tool, and consider allowing a burst before day 280 if a hard freeze arrives early.
