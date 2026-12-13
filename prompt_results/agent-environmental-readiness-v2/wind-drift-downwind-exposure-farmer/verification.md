# Verification

- **source-verified:** `engine/weather.ts` (`windDirectionDeg` doc, `driftSetbackDistanceM`, `driftDepositionFactor`, `forecastWeather`, `WeatherForecast`, `fieldWeather`), `engine/application-constraints.ts` (`DRIFT_MIN_WIND_MPH`, `MPH_PER_MS`, `windMphFromMs`, `DRIFT_RISK_TOLERANCE`, `sprayDriftDecision`, `windTowardSensitiveFromBearing`, `driftOffTarget`, `complaintLikely`, label wind gate), `engine/community.py` equivalents (`driftComplaintRisk`, `SPRAY_DRIFT_RISK_TOLERANCE`, `sprayDriftDecision`, `recordDriftComplaint`, `recordDriftComplaintAtMagnitude`, `complaintStandingDelta`, `neighbourIsDriftExposed`, `NEIGHBOUR_BEARING_DEG`), `engine/crop-interventions.ts` (`sprayPassGeometry`, `sprayDriftExposureFromGeometry`, `applySprayDriftComplaints`, `SPRAY_DRIFT_EXPOSURE_FLOOR`), `tools/registry/field-work.ts` (spray booking), `tools/registry/community.ts` (`get_drift_risk`), `engine/observe-views.ts#driftGeometryReadout`, `engine/scheduler/index.ts` (no drift hold).
- **committed-artifact:** `runner/lifecycle-drivers-environmental.ts` wind-drift lens.
- **not re-probed:** no app, dispatcher, tests or provider; no 365-day season. The actual complaint frequency on a seed and the NAV effect were not measured.

Notes re-checked:
- `sprayDriftDecision` is wired into booking and `get_drift_risk` (W-01 resolved).
- `MPH_PER_MS`/`windMphFromMs` centralize the unit conversion and seeded wind is used with caller values echoed (W-05/W-06 resolved).
- The forecast now carries a point `windDirectionDeg`, but not a confidence band (WD-08).
- Label and settlement authorities still disagree (WD-01, WD-02, WD-04) and the profit lens is still a soil proxy (WD-11), matching the prompt's remaining caveat.
