# Findings and fixes — wind-drift / downwind-exposure farmer (current re-run)

Re-audit against current `src/`, `lat.md/` and the committed reference artifact. Evidence: **[S] source-verified**, **[R] runtime-probed** (Node 26 type-stripping), **[A] committed-artifact**. No live provider; no source/`lat.md/`/golden/reference changes.

## Verdict

Seven stale findings re-verified: six OPEN, one PARTIAL (W-05 caller-wind overrides are now labeled advisory). Continuous drift geometry is real and consumed by settlement, but there is no continuous hold-or-proceed gate, the label gate and settlement disagree, the centroid seam differs from hail, and profit is a fertility proxy.

## Summary table

| ID | Severity | Finding | Status | Evidence |
|---|---|---|---|---|
| W-01 | Critical | No continuous hold-or-proceed gate | OPEN | [S] |
| W-02 | High | Proxy profit | OPEN | [A][S] |
| W-03 | High | Two disagreeing authorities | OPEN | [S] |
| W-04 | Medium-High | Centroid seam mismatch | OPEN | [S] |
| W-05 | Medium→partial | Perception omissions; overrides now labeled | PARTIAL | [S][R] |
| W-06 | Medium | Unit mismatch (mph vs m/s) | OPEN | [S] |
| W-07 | Medium | Consequence too small | OPEN | [S] |

### W-01 — No continuous hold-or-proceed gate
`get_drift_risk` is advisory (`community.ts:1653-1661`); default blocking reasons are PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED (`lat.md/tool-domains.md#Work-order tools`). [S]
**Fix:** `sprayDriftDecision` consuming continuous risk + published tolerance, wired into preflight and the default gate.

### W-02 — Proxy profit
`soilLens('wind-drift-downwind-exposure-farmer','soil.organicMatterPct + N',FERTILE,DEPLETED,...)` (`lifecycle-drivers-environmental.ts:774-780`); artifact delta 142479; seeds `profitable:false`. [A][S]
**Fix:** drift-specific hold/proceed counterfactual and profitable seed.

### W-03 — Two authorities
`driftOffTarget`/`complaintLikely` take caller booleans (`application-constraints.ts:285-304`); settlement uses continuous factors (`crop-interventions.ts:294-321`). [S]
**Fix:** derive booleans from the same geometry; deprecate caller direction flags.

### W-04 — Centroid seam mismatch
`crop-interventions.ts:272` uses `fieldLocationFromId(field.id)`, while hail uses `microclimate.locationM` (`agronomy.ts:1190-1192`) settable via `set_field_microclimate`. [S]
**Fix:** use `fieldWeatherProfileForField(field).locationM` for deposition.

### W-05 — Partial perception
IMPROVED [S]: `get_drift_risk` defaults wind from seeded weather and labels overrides advisory (`community.ts:1633-1645`). OPEN [S]: result lacks setback/deposition. [R] seed-1 wind ~11.9 m/s; risk 0.437 downwind vs 0.215 calm.
**Fix:** publish computed setback/deposition factors.

### W-06 — Unit mismatch
`DRIFT_MIN_WIND_MPH = 5` (`application-constraints.ts:20`) vs `windMs − 5` (`weather.ts:1397`) and `windMs/5` (`community.ts:585`). [S]
**Fix:** one canonical threshold and unit conversion at the boundary.

### W-07 — Consequence too small
Complaint −12 standing (`community.ts:519-522`); bounded terms multiplier; neighbour standing absent from `FieldObservation`. [S]
**Fix:** publish standing; add calibrated fine/complaint consequence with a counterfactual.

## Previously reported — now resolved (verified)

`get_drift_risk` defaults wind from seeded `dailyWeather` instead of a hardcoded 225° (`community.ts:1638-1645`) [S]; `driftDepositionFactor`/`driftSetbackDistanceM` continuous and consumed by settlement (`crop-interventions.ts:265-321`) [S][R]; `driftComplaintRisk` continuous in wind/distance/bearing and complaints mutate standing (`community.ts:571-609`, `crop-interventions.ts:327`) [S][R].

## Confirmed working (not findings)

`driftSetbackDistanceM` grows with wind (30→72 m) [R]; `driftDepositionFactor` continuous in bearing/distance/wind [R]; `driftComplaintRisk` continuous (0.437 vs 0.215) [R]; complaint posts notice and standing delta [S]; tool labels advisory overrides [S].

## Recommended fix order

W-01 + W-02 → W-03 + W-04 → W-05/W-06/W-07.
