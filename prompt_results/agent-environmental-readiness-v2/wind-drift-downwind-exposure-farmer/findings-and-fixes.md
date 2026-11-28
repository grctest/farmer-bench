# Findings and fixes — wind-drift / downwind-exposure farmer

Source-first v2 re-audit against the **current** source. `[source-verified]` = current-tree file/symbol evidence; `[runtime-probed]` = probes executed with Node 26 type-stripping (no `bun`); `[committed-artifact]` = checked-in reference file. No live provider; no source/`lat.md/`/golden/reference changes. Findings that no longer reproduce are explicitly marked **RESOLVED** in the last section.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| W-01 | **Critical** | No continuous hold-or-proceed gate | OPEN | 4 |
| W-02 | **High** | Proxy profit | OPEN | 7 |
| W-03 | **High** | Two disagreeing authorities | OPEN | 4,5 |
| W-04 | **Medium-High** | Centroid seam mismatch | OPEN | 3 |
| W-05 | **Medium** | Perception omissions | OPEN | 1,5 |
| W-06 | **Medium** | Unit mismatch | OPEN | 2,4 |
| W-07 | **Medium** | Consequence too small | OPEN | 6 |

## W-01 — Critical — No continuous hold-or-proceed gate (OPEN)

- **Evidence [source-verified]:** `lat.md/tool-domains#Work-order tools` pins default blocking reasons to PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED; `driftComplaintRisk` is advisory in `get_drift_risk` (`community.ts:1653`) with no HOLD/PROCEED decision.
- **Why it blocks:** A high-risk spray proceeds after a warning; the defining decision is unavailable.
- **Fix:** Add a `sprayDriftDecision` helper consuming continuous risk and a published tolerance, wired into a spray preflight tool and the default gate.

## W-02 — High — Proxy profit (OPEN)

- **Evidence [committed-artifact]:** Seeds 1/2/3 all `profitable:false`; `soilLens("wind-drift-downwind-exposure-farmer", "soil.organicMatterPct + N", FERTILE, DEPLETED, …)` (`runner/lifecycle-drivers-environmental.ts:771-777`).
- **Why it blocks:** No fixed-seed reward for wind-smart timing.
- **Fix:** Drift-specific counterfactual and NAV band; seed floor.

## W-03 — High — Two disagreeing authorities (OPEN)

- **Evidence [source-verified]:** `application-constraints.ts#driftOffTarget:285-291`/`#complaintLikely:294-304` take caller booleans; settlement uses continuous `driftDepositionFactor`/`driftComplaintRisk` (`crop-interventions.ts:265-321`).
- **Why it blocks:** The gate can say safe while settlement computes exposure.
- **Fix:** Derive the boolean from the same geometry; deprecate caller-supplied direction flags.

## W-04 — Medium-High — Centroid seam mismatch (OPEN)

- **Evidence [source-verified]:** `crop-interventions.ts:272` calls `fieldLocationFromId(field.id)` while hail uses `microclimate.locationM` (`agronomy.ts:1208-1210`) and the agent can set it (`quotes.ts:926-1016`).
- **Why it blocks:** Moving a field changes hail exposure but not drift deposition.
- **Fix:** Use `fieldWeatherProfileForField(field).locationM` as the deposition source.

## W-05 — Medium — Perception omissions (OPEN)

- **Evidence [source-verified]:** `get_drift_risk` result (`community.ts:1646-1661`) lacks setback/deposition; caller wind overrides unlabeled advisory; [runtime-probed] seed-1 wind reaches 11.9 m/s.
- **Why it blocks:** The richer real geometry is hidden from the agent.
- **Fix:** Publish computed factors and label overrides.

## W-06 — Medium — Unit mismatch (OPEN)

- **Evidence [source-verified]:** `DRIFT_MIN_WIND_MPH = 5` (`application-constraints.ts:20`) vs `max(0, windMs − 5)` (`weather.ts:1383`) and `windMs/5` (`community.ts:585`).
- **Why it blocks:** The label threshold and geometry knee disagree.
- **Fix:** One canonical threshold in one unit, converted at the boundary.

## W-07 — Medium — Consequence too small (OPEN)

- **Evidence [source-verified]:** Complaint docks 12 standing; multiplier `0.95 + standing/1000` (≤0.012 move); standing absent from `FieldObservation`.
- **Why it blocks:** Drift is rationally ignorable.
- **Fix:** Publish standing and add a calibrated fine/complaint count with a paired counterfactual.
## Previously reported — now resolved (verified in current source)

- `get_drift_risk` now defaults wind direction from seeded `dailyWeather` rather than a hardcoded 225° (`community.ts:1638-1645`).
- `driftDepositionFactor` and `driftSetbackDistanceM` are continuous and consumed by settlement (`crop-interventions.ts:265-321`).
- `driftComplaintRisk` is continuous in wind/distance/bearing (`community.ts:571-609`) and complaints mutate standing (`crop-interventions.ts:327`).

## Recommended fix order

1. W-01, W-02 — continuous decision gate and real counterfactual/profit floor.
2. W-03, W-04 — single geometry authority and consistent centroid.
3. W-05, W-06, W-07 — perception parity, unit consistency, material consequence.
