# Stage 2 — Outage report

Question: can the agent report an outage, and is it bounded and modelled?

## What works

- **source-verified** `src/farmbench/engine/power-system.ts#reportGridOutage` validates
  `days` as a safe integer in `1..MAX_OUTAGE_DAYS` (30), refuses a second report while the
  grid is already down unless `extend`, and writes `gridUp: false`,
  `outageDaysRemaining`, `cause` from a closed cause set (`storm`, `derecho`, `hail`,
  `blizzard`, `winter_storm`, `power_outage`, `unspecified`, `unclassified`) and generator
  fields defaulted from prior state.
- **source-verified** `report_grid_outage` is exposed as a real tool in
  `src/farmbench/tools/registry/operations.ts:901` and the event system calls the same
  helper for storm events (`reportStormGridOutage`), so natural storms and agent reports
  share one state representation.
- **source-verified** `extend` sets `min(MAX_OUTAGE_DAYS, max(priorRemaining, days))`, so a
  single call cannot exceed 30 days.

## Gaps

- **source-verified** nothing caps the number of `extend` calls or total outage days per crop
  year. An agent can keep extending 30 days at a time, including across the year boundary,
  which is the prompt's "[High] `report_grid_outage extend` remains caller-controlled and
  unbounded across the year" caveat.
- A self-reported outage is indistinguishable from a storm-caused one except by `cause`,
  and it grants no damages/insurance path; the agent can self-inflict an outage purely to
  exercise generator bookkeeping.

## Fix

- `src/farmbench/engine/power-system.ts#reportGridOutage`: track `outageDaysReportedThisYear`
  and cap cumulative extension (e.g. 30 days/year), and refuse `extend` without a live storm
  or incident id.
