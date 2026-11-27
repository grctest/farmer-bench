# Stage 7 — NAV scoring

**Question:** does `sensorCapitalCents` bucket the capital at settlement rather than losing it?

**Source-verified — yes.** `src/farmbench/engine/scoring.ts#sensorCapitalCents` (lines 233-239) sums `sensorResidualCents(sensor.kind)` for every active `state.sensors` record. `#sensorResidualCents` (`info-sensors.ts:224-235`) maps each `SensorState.kind` back to its catalog id and returns the catalog `costCents` — explicitly at or below purchase cost so buying cannot mint NAV. `computeDetailedNav` calls it at line 589 and includes it as the `sensors` bucket in the returned breakdown (line ~621), which feeds both holding and forced-liquidation bases through `scoreFarmRun`.

The purchase debit (`payCash`) removes cash at buy time; the NAV bucket adds the residual value back, so a sensor is capital rather than a pure expense. Expired/inactive sensors contribute zero through the `active` check, so capital decays only when a device genuinely stops reporting.

**Verdict:** functional. No finding. **Optional polish:** publish the `sensors` NAV line in `get_nav_breakdown` alongside the other buckets so the agent can verify the purchase was scored (the breakdown already carries the field; this is an exposure check, not a state bug).
