# Stage 5 — Compound disaster

Question: do storm campaigns add real outage steps?

## What works

- **source-verified** `src/farmbench/engine/weather-compound-disasters.ts`
  (`COMPOUND_DISASTER_CAMPAIGNS`, weather-compound-disasters.ts:37-197) declares five
  multi-hazard campaigns with typed steps (`offsetDays`, `durationDays`, `severity`), and
  `compoundDisasterSchedule` / `activeCompoundDisasters` (weather-compound-disasters.ts:205-249)
  resolve them.
- **source-verified** the campaign's `power_outage` step now really cuts the grid
  (the prompt's F-01 claim): campaign steps are appended to `triggered`
  (`src/farmbench/engine/events.ts:874-915`), `CAMPAIGN_STEP_EVENT_IDS` maps
  `power_outage → power_outage` (events.ts:741-752), `GRID_OUTAGE_EVENT_IDS` includes it
  (events.ts:423-426), and the outage loop calls `reportGridOutage` (events.ts:1144-1153).
  The same loop opens a `power_outage` incident with a handoff notice
  (events.ts:1102-1143).
- **source-verified** overlapping hazards feed `compoundEventFactor`
  (events.ts:1443-1450) and the compound loss factor is applied to outage severity through
  `eventSeverityMagnitude` (events.ts:434-453).
- **source-verified** `INCIDENT_PLAYBOOKS.power_outage` exists with two actions
  (`src/farmbench/engine/emergency-response.ts:88-104`), and `openIncident` is seed-derived
  and capped at `MAX_INCIDENTS` = 12 (emergency-response.ts:160-161, 363-429).

## Gaps

- **source-verified** the campaign step's declared `durationDays` and `severity` do not
  reach the outage model. The step's raw severity is stored as `rawSeverity`
  (events.ts:895-903) but `eventSeverityMagnitude` reads only the banded `severity` string
  plus `compoundFactor` (events.ts:434-453), and `stormOutageDays('storm', severity)`
  (power-system.ts:446-455) caps at 4 nights. A `derecho_recovery` power step declared
  3 days at 0.8 behaves as a 4-night outage; whether it is 3 or 4 depends on how many
  hazards overlap, not on the step.
- **source-verified** the same caps disagree with calibration: lat.md `weather` and
  `CALIBRATED_EXTREMES` publish a derecho outage band of 5–14 days
  (`src/farmbench/engine/calibrated-weather.ts:319-335`), while the live path can never
  exceed 4 nights (`stormOutageDays`, and `MAX_OUTAGE_DAYS` = 30 is only reachable by
  self-reporting).
- **source-verified** same-day steps collide. In `derecho_recovery` the derecho and
  power_outage steps both land on offset 0; the first report succeeds and the second gets
  `ALREADY_OUT` and is dropped (events.ts:1144-1154). The outage length is whatever the
  first hazard computed.
- **source-verified** staging one catalog event through `arm_disaster_campaign` with
  `eventId` (registry/events.ts:243-303) only appends an `EventState` via `armCatalogEvent`
  (`events.ts:357-411`). The grid-outage and structure-damage loops iterate `triggered`
  events of that tick (events.ts:1102-1202), not pre-armed `state.events`, so staging
  `power_outage` does not cut power even though the tool advertises reaching "low-rate or
  otherwise unreachable hazards" (registry/events.ts:248). Only consumers that read
  `state.events` by id (drought, flood exposure, compound factor) see it.
- **source-verified** the incident playbook cannot mitigate a power outage:
  `start_generator` has no handler anywhere in `src/` (the only occurrence is the playbook
  declaration at emergency-response.ts:94), and `check_cold_chain` merely sets
  `coldStore: true` on structures (emergency-response.ts:277-286), which reduces flood
  damage (infrastructure-assets.ts:1814-1826,1849-1850), not power loss. Because
  containment is `actions.length / total` (emergency-response.ts:181-188), paying
  1,800 + 1,400 cents marks the incident contained and stops the unmitigated-loss posting
  (emergency-response.ts:644-653) without restoring power or cold chain.
- **source-verified** `activeDisasterCampaign` is never cleared at the year boundary
  (no writer outside arming; run-config.ts:70,284), and campaign event ids include the year
  (events.ts:883), so an armed campaign replays every year of a multi-year run.

## Fix

- Carry the campaign step's own magnitude into the outage: use `rawSeverity` (as
  `eventMagnitude` already does, events-breadth.ts:56-70) and pass `durationDays` into
  `reportGridOutage`, then reconcile with the calibrated 5–14 day derecho band.
- De-duplicate same-day grid-outage steps by taking the maximum outage instead of the first
  successful report.
- Make pre-armed events enter the same effect resolution when their window opens (e.g.
  process `state.events` whose `startTick` is now inside the tick for grid-outage and
  damage), or remove the `eventId` staging claim.
- Implement `start_generator` against the power seam (set transfer/auto-start and require
  fuel) and rename or re-scope `check_cold_chain` to the cold-chain systems it claims; do
  not count a no-op action toward containment.
- Clear the active campaign at the crop-year rollover.
