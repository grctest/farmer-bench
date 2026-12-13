# Stage 6 - Alerts

`waterOpsAlerts`, `thermalReserveForHerd`, and whether warnings precede losses.

## What works

- `waterOpsAlerts` (`water-operations.ts:1065-1106`) reports unresolved frost
  arms that are due and one alert per herd from its latest trough check, and it
  is wired into the observation alert list (`observe-views.ts:4418`).
- A proactive freeze alert exists: `water:freeze:${herd.id}` fires at
  `frozenFraction >= 0.5` with `enablingTool: manage_water_ops`
  (`observe-alerts.ts:1657-1665`). This is ahead of the next night, based on
  the fraction the last night wrote.
- `thermalReserveForHerd` (`livestock-tick.ts:220-363`) publishes
  `COLD_STRESS_DANGER` (wind chill) and `WATER_AVAILABILITY_LOW` notices
  (`livestock-tick-helpers.ts:217-229`), so warnings can precede mortality.
- Alert ids carry year/day and are de-duplicated.

## What is broken or missing

1. **No forecast-driven freeze warning.** The freeze alert only fires after a
   night has already written `frozenFraction >= 0.5`; there is no look-ahead on
   tomorrow's `tMinC` (contrast the feedlot heat window, which forecasts
   `observe-alerts.ts:1636-1655`). An agent that plans heaters and reserves
   gets no advance warning. Severity: High (with stage 1's 10 C reserve read).
2. **The alerts are gated on `waterQuality` existing.** `thermalReserveForHerd`
   only rewrites `frozenFraction` when `herd.waterQuality !== undefined`
   (`livestock-tick.ts:316-324`), `waterAvailabilityForHerd` only posts
   `WATER_AVAILABILITY_LOW` when it exists
   (`livestock-tick-helpers.ts:217`), and the freeze alert reads it. Starting
   herds have no record (`scenario.ts:236`), so the warnings are silent exactly
   when the herd is unmanaged.
3. **`waterOpsAlerts` is post-hoc and severities disagree.** It only reports
   troughs the agent has already checked (`latestByHerd` over
   `ops.troughChecks`) at severity `medium`, while the observation freeze alert
   is `high`. The `status` action returns only alert ids, not messages
   (`water-operations.ts` status case, line 403).
4. **`thermalReserveForHerd` does not expose the heater opportunity.** It
   computes the frozen fraction but returns no `enablingTool`/next action; the
   cold notice names shelter, not water heating.

## Fixes

- Add a forecast look-ahead: when tomorrow's `tMinC` crosses 0 C (or a
  threshold band), emit a freeze-window alert with
  `enablingTool: manage_water_ops action:heater` and the expected frozen
  fraction.
- Initialize `waterQuality` for starting herds, or make the notices fire from
  the computed availability rather than the persisted record.
- Return full alert objects (message, severity, enabling tool) from
  `action:status`, and align severities across the two water alert families.
- Add a water-heating hint to the cold-stress notice when the trough is
  unheated.
