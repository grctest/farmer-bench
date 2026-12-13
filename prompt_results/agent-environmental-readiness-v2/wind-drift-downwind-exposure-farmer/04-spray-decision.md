# Stage 4 - Spray decision

Question: can the agent hold or proceed on a spray work order using the computed drift risk rather than only a binary gate?

## Booking path

`tools/registry/field-work.ts` `spray_field`:

1. Reads regional `dailyWeather(seed, day)`.
2. Computes `driftComplaintRisk(state, {windMs, windDirectionDeg}, cropId)`.
3. Calls `application-constraints.ts#sprayDriftDecision({risk})` with the default `DRIFT_RISK_TOLERANCE` 0.35.
4. On HOLD returns `PRECONDITION_FAILED` with `code: DRIFT_RISK_EXCEEDED`, risk, tolerance, detail and `enablingTool: get_drift_risk`.

Separately, the label check (`checkApplicationLabel`) still applies the binary `driftOffTarget(windMph, windTowardSensitive)` at `DRIFT_MIN_WIND_MPH` 5, plus wind ceiling, inversion, rainfast and buffer reasons.

`get_drift_risk` (`tools/registry/community.ts`) uses the community wrapper `sprayDriftDecision(risk)`, which hardcodes `SPRAY_DRIFT_RISK_TOLERANCE` 0.25.

## What works

- The booking decision is continuous (risk-based), not only the binary label gate.
- A refusal is actionable: it names the enabling tool and echoes the computed risk.
- The risk itself is continuous and state-derived; caller wind is ignored.

## Problems

- **WD-04 - two tolerances.** The same risk is HOLD at booking only above 0.35, but HOLD in the advisory tool above 0.25. A risk of 0.30 is PROCEED at booking and HOLD in `get_drift_risk`, contradicting `lat.md/compliance-trade.md`'s one-tolerance claim.
- **WD-02 - different weather objects.** Booking uses regional `dailyWeather`; settlement uses `fieldWeather` (stage 6). A field's local wind can exceed the regional value, so a booking allowed at 0.34 can settle as a higher exposure. `get_drift_risk` also reads regional weather (line 1873), so the readout cannot warn about the field value.
- **WD-06 - no hold on an active spray.** Once the order is active, rising wind or a shift toward a neighbour does not pause it or warn the agent; `runScheduler` has no drift check. The agent must guess to call `pause_work_order`.

## Stage verdict

Continuous decision at booking: yes. One consistent authority across booking, readout and settlement: no.
