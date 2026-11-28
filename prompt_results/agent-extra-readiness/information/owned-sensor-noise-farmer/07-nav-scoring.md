# Stage 7 — NAV scoring

Sensor capital is bucketed into NAV at settlement, not lost. **Works.** [source-verified]

- `sensorCapitalCents(state)` sums `sensorResidualCents(sensor.kind)` for `state.sensors` with `active === true` (`src/farmbench/engine/scoring.ts:233-239`), called in the NAV roll-up at `:589`.
- `sensorResidualCents` prices each public sensor kind at or below its catalog purchase cost (`src/farmbench/engine/info-sensors.ts:219-235`), so purchase cannot mint net NAV.
- Note: the function is module-private (not exported), but it is live via the NAV call. [source-verified]
- Design intent: `lat.md/scoring.md#NAV and outcomes`. [committed-artifact]

Verdict: capital survives to settlement; see F1 for the expiry caveat.
