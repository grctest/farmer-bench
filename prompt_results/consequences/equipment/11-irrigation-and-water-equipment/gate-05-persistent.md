# Gate 5 - Persistent

Field water, moisture, burst/overdue debt, right expiry, condition and damaged
output survive their documented boundaries.

## Evidence (source-verified)

- `field.soil.waterMm`, `water.usedMl`, rights with `expiresYearIndex`,
  `wells[].condition`, `field.winterisedYearIndex/Day`, `burstUntilDay`,
  `burstCostPosted` persist on state.
- Infrastructure assets persist `conditionPct`, `failed`, due days and notice stamps.
- Structures persist condition/resale and storm stamps.
- Crop water damage persists in stand quality and harvested lot grade.
- Year boundary: nothing clears burst debt, right expiry, well condition or
  drought legacy in source; winterisation is year-stamped and renews.
- No 730-day replay was executed.

## Verdict

Persistent in source; runtime carryover not re-probed.
