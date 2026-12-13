# Findings and fixes - wind-drift-downwind-exposure farmer

Severity-ranked. Evidence classes: **source-verified**, **committed-artifact**, **not re-probed**. No runtime probes were authorized.

Counts: **High 3, Medium 4, Low 4.**

| Id | Severity | Summary |
|---|---|---|
| WD-01 | High | Wind-direction convention inverted between deposition and complaint/label risk |
| WD-02 | High | Booking and `get_drift_risk` read regional weather; settlement reads field weather |
| WD-03 | High | Settlement deposition distance decay never falls below 0.5 |
| WD-04 | Medium | Two drift tolerances (0.35 vs 0.25) give contradictory HOLD/PROCEED |
| WD-05 | Medium | Drift geometry readout disagrees with settlement geometry |
| WD-06 | Medium | No engine-side drift hold on a running spray |
| WD-07 | Medium | Complaint feedback into spray operations is opt-in |
| WD-08 | Low | Forecast has a point wind direction but no direction band |
| WD-09 | Low | `complaintLikely` has no live caller |
| WD-10 | Low | Setback pivot is 5 m/s while the drift minimum is 5 mph |
| WD-11 | Low | Drift counterfactual lens is a soil proxy |

## WD-01 - Wind-direction convention inverted

- **Evidence:** source-verified. `weather.ts#DailyWeather` documents `windDirectionDeg` as "direction the wind blows toward"; `weather.ts#driftDepositionFactor` compares the target bearing directly with it; `community.ts#driftComplaintRisk` and `application-constraints.ts#windTowardSensitiveFromBearing` use `(windDirectionDeg + 180) % 360`.
- **Why it matters:** the deposition leg and the risk leg peak 180 degrees apart. `applySprayDriftComplaints` multiplies deposition by `(1 + risk)`, so an upwind neighbour still gets a boosted complaint probability. The booking HOLD/PROCEED also disagrees with the deposition readout.
- **Exact fix:** pick one convention. Under the documented "toward" convention remove the `+180` in `driftComplaintRisk` and `windTowardSensitiveFromBearing`; otherwise change the doc and add `+180` inside `driftDepositionFactor`. Add a unit test pinning it.
- **Positive regression:** wind 90 deg, neighbour due east -> deposition > 0 and risk > 0; neighbour due west -> deposition 0.
- **Negative regression:** a calm day behaves exactly as today for both legs (same nonzero 0.4 base).

## WD-02 - Booking reads regional weather, settlement reads field weather

- **Evidence:** source-verified. `tools/registry/field-work.ts` spray handler uses `dailyWeather(seed, day)`; `tools/registry/community.ts` `get_drift_risk` uses `dailyWeather`; settlement `crop-interventions.ts#sprayPassGeometry` uses `fieldWeather(dailyWeather(...), seed, fieldId, day)`.
- **Why it matters:** the gate the agent is held to and the exposure it is charged for come from different weather objects; a field microclimate can push settled exposure above the gate (or the reverse).
- **Exact fix:** use `weatherForField({seed, yearIndex, day, fieldId, profile: fieldWeatherProfileForField(field), climate})` in the booking gate and in `get_drift_risk` when a field id is supplied, matching settlement.
- **Positive regression:** a field whose local wind exceeds the regional wind refuses a booking the old gate allowed.
- **Negative regression:** a neutral-profile field yields the identical decision as before.

## WD-03 - Settlement deposition distance decay never below 0.5

- **Evidence:** source-verified. `crop-interventions.ts#sprayDriftExposureFromGeometry` passes `maxDistanceM: Math.max(2_000, distance * 2)`; `driftDepositionFactor` computes `maxDistance = max(distance, maxDistanceM)` and `distanceDecay = 1 - distance/maxDistance`, which is 0.5 for every distance >= 1 km.
- **Why it matters:** distance stops mattering at settlement - a 10 km neighbour keeps half the distance term. The observation readout (no `maxDistanceM`) decays to zero at 2 km, so the two disagree.
- **Exact fix:** pass a fixed physical maximum distance (e.g. the drift-adjacent bound or a published `DRIFT_MAX_DISTANCE_M`) instead of `distance * 2`, and share it between settlement and the readout.
- **Positive regression:** a 5 km target gets much less deposition than a 500 m target.
- **Negative regression:** inside the buffer the factor stays 0, and a 500 m target keeps its current value.

## WD-04 - Two drift tolerances

- **Evidence:** source-verified. `application-constraints.ts#DRIFT_RISK_TOLERANCE` is 0.35 and is the booking default; `community.ts#SPRAY_DRIFT_RISK_TOLERANCE` is 0.25 and is used by `get_drift_risk`.
- **Why it matters:** the same risk 0.30 is PROCEED at booking and HOLD in the advisory tool; `lat.md/compliance-trade.md` claims one tolerance authority.
- **Exact fix:** use one exported tolerance everywhere (0.25 for the stricter gate is recommended), or accept an explicit tolerance argument and publish it in every tool payload.
- **Positive regression:** risk 0.30 yields HOLD in booking, readout and observation.
- **Negative regression:** risk 0.10 yields PROCEED everywhere.

## WD-05 - Drift geometry readout disagrees with settlement

- **Evidence:** source-verified. `observe-views.ts#driftGeometryReadout` hardcodes `bufferM = 30`, reports `nearestTargetDistanceM` as kilometres, filters only sensitiveCrop/water_body/beekeeper, and calls deposition without `maxDistanceM`.
- **Why it matters:** the agent sees a different setback, unit, neighbour set and distance curve than the path that charges complaints. The field name claims metres but carries km.
- **Exact fix:** pass the product/ticket buffer, convert to metres (or rename to `nearestTargetDistanceKm`), filter with `neighbourIsDriftExposed(neighbour, sprayedCropId)`, and use the same `maxDistanceM` as settlement.
- **Positive regression:** a town at 2 km appears in the readout and the deposition matches the settlement helper for the same inputs.
- **Negative regression:** no neighbours -> deposition 0 and fields omitted as today.

## WD-06 - No engine-side drift hold on a running spray

- **Evidence:** source-verified. `engine/scheduler/index.ts#runScheduler` has no drift check on active spray orders; drift is only checked at booking and in reads.
- **Why it matters:** rising wind or a shift toward a neighbour mid-pass is not paused or warned; the agent has to guess to call `pause_work_order`.
- **Exact fix:** in the scheduler, for active `spray_field` orders compute `sprayDriftDecision` from current field weather and pause (or emit `DRIFT_RISK_EXCEEDED` with `enablingTool: pause_work_order`) above the tolerance.
- **Positive regression:** an active order pauses when risk crosses the tolerance.
- **Negative regression:** under-tolerance orders are untouched and the hash is unchanged.

## WD-07 - Complaint feedback into spray operations is opt-in

- **Evidence:** source-verified. `run-config.ts#sprayStandingPricingEnabledFor` gates `tools/work-order-planning.ts#pricedSprayStandingMultiplier`; the default run leaves the spray bill unpriced by standing.
- **Why it matters:** by default a complaint changes standing, reputation and neighbour terms but not the spray operation itself, so the "feeds back into future operations" loop is weaker than the prompt expects.
- **Exact fix:** enable the flag in the standard ruleset, or always publish the standing multiplier with `settlementInput: false` so the agent can see and choose.
- **Positive regression:** with the flag on, a low-standing run prices the next spray bill higher.
- **Negative regression:** with the flag off the published `sprayBillPricing` stays advisory and hashes do not move.

## WD-08 - Forecast has point wind direction but no band

- **Evidence:** source-verified. `weather.ts#forecastWeather` returns `windDirectionDeg: truth.windDirectionDeg`, but `WeatherForecast.confidence` has no wind-direction interval and `observe-alerts.ts#publishedForecastBand` omits it.
- **Why it matters:** a drift-aware agent can see tomorrow's direction but not its uncertainty, so it cannot judge whether a shift is plausible.
- **Exact fix:** add a circular direction interval (wrapped p10/p90) to the confidence object and the published band, plus `tightenForecastInterval` handling.
- **Positive regression:** the day+2 forecast reports a direction band.
- **Negative regression:** consumers that ignore the new field are unchanged.

## WD-09 - `complaintLikely` has no live caller

- **Evidence:** source-verified. Defined in `application-constraints.ts`, exported through `public/engine.ts` and `public/engine-misc.ts`; no engine or tool caller.
- **Why it matters:** it looks like the complaint gate, but settlement uses `driftComplaintRisk` + deposition; two similar formulas invite drift.
- **Exact fix:** either use it as a pre-filter in `applySprayDriftComplaints` or remove it from the engine and both barrels.
- **Positive regression:** as a pre-filter there is no behavioural change (its rejects have zero deposition).
- **Negative regression:** the public export set check stays green if removed from both barrels.

## WD-10 - Setback threshold and drift minimum use different units

- **Evidence:** source-verified. `weather.ts#driftSetbackDistanceM` pivots on `max(0, windMs - 5)` (m/s) while `application-constraints.ts#DRIFT_MIN_WIND_MPH` is 5 mph (`DRIFT_MIN_WIND_MS` 2.24).
- **Why it matters:** between 5 mph and ~11 mph the drift gate treats wind as material while the setback is still at its base.
- **Exact fix:** use `DRIFT_MIN_WIND_MS` as the setback pivot, preserving the m/s formulation from one constant; note the numeric change in the golden update.
- **Positive regression:** at 4 m/s the setback exceeds the base buffer.
- **Negative regression:** at or below 2.24 m/s the setback equals the base.

## WD-11 - Drift counterfactual lens is a soil proxy

- **Evidence:** committed-artifact + source-verified. `lifecycle-drivers-environmental.ts` declares `soilLens('wind-drift-downwind-exposure-farmer', 'soil.N/P/K + organic matter', ...)`.
- **Why it matters:** the published lens prices a soil fertility contrast, not a drift event, wind, geometry or complaint; it would produce the same delta with all drift code removed.
- **Exact fix:** add a paired lens that sprays the same field/seed with wind toward and away from a neighbour (or with the complaint path enabled/disabled) and asserts the signed NAV delta with both terminal hashes.
- **Positive regression:** the lens fails if the drift complaint path is disabled.
- **Negative regression:** the existing proxy lane keeps its id and value.
