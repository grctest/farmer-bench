# Findings and fixes — wind-drift / downwind-exposure farmer

Source-first v2 re-audit. `[source-verified]` = current-tree evidence; `[runtime-probed]` = probes I actually ran with Node 26 type-stripping (no `bun`). No live provider; no source/`lat.md/`/golden/reference changes.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| W-01 | **Critical** | No continuous hold-or-proceed gate: default label policy books a violation + warning, so a high-risk spray proceeds. | 4 |
| W-02 | **High** | Lens counterfactual is a soil N/P/K patch with no drift input; all seeds unprofitable. | 7 |
| W-03 | **High** | Decision gate uses boolean `windTowardSensitive` while settlement uses continuous geometry; two disagreeing authorities. | 4, 5 |
| W-04 | Medium-High | `applySprayDriftComplaints` uses `fieldLocationFromId` directly, ignoring the settable microclimate centroid that hail uses. | 3 |
| W-05 | Medium | `get_drift_risk` omits setback/deposition and accepts caller wind overrides as advisory without labeling them. | 1, 5 |
| W-06 | Medium | 5 mph label threshold vs 5 m/s geometry knee; inconsistent units at the boundary. | 2, 4 |
| W-07 | Medium | Small standing penalty makes drift rationally ignorable; standing not in observation. | 6 |

## W-01 — Critical — no continuous gate

- **Evidence [source-verified]:** `lat.md/tool-domains#Work-order tools` pins default blocking reasons to `PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED`, with wind/drift added only in strict runs; `driftComplaintRisk` is advisory in `get_drift_risk` (`registry/community.ts:1653-1657`) with no `HOLD`/`PROCEED` decision.
- **Fix:** add a `sprayDriftDecision` helper consuming continuous risk and a published tolerance, wired into a spray preflight tool and the default gate.

## W-02 — High — proxy profit

- **Evidence [runtime-probed from artifact]:** seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`. [source-verified] `soilLens('wind-drift-downwind-exposure-farmer', 'soil.organicMatterPct + N', FERTILE, DEPLETED, ['sheltered','wind-drifted'])` (`lifecycle-drivers-environmental.ts:771-777`) → `soilTransform:257-264`.
- **Fix:** drift-specific counterfactual and NAV band; seed floor.

## W-03 — High — two authorities

- **Evidence [source-verified]:** `application-constraints.ts#driftOffTarget:285-291` and `#complaintLikely:294-304` take caller booleans; settlement uses `driftDepositionFactor`/`driftComplaintRisk` over seeded wind (`crop-interventions.ts:294-321`).
- **Fix:** derive the boolean from the same geometry; delete or deprecate caller-supplied direction flags.

## W-04 — Medium-High — centroid seam mismatch

- **Evidence [source-verified]:** `crop-interventions.ts:272` calls `fieldLocationFromId(field.id)`, while hail uses `microclimate.locationM` (`agronomy.ts:1208-1210`) and the agent can set it (`quotes.ts:926-1016`).
- **Fix:** use `fieldWeatherProfileForField(field).locationM` as the deposition source.

## W-05 — Medium — perception omissions

- **Evidence [source-verified]:** `get_drift_risk` result (`registry/community.ts:1646-1661`) lacks setback/deposition; caller wind overrides (`:1640-1645`) are not labeled advisory. `[runtime-probed]` seed-1 wind reaches 11.9 m/s and 221 directions, so the real geometry is richer than the read.
- **Fix:** publish the computed factors and label overrides.

## W-06 — Medium — unit mismatch

- **Evidence [source-verified]:** `DRIFT_MIN_WIND_MPH = 5` (`application-constraints.ts:20`) vs `driftSetbackDistanceM`'s `max(0, windMs − 5)` (`weather.ts:1383`) and `driftComplaintRisk`'s `windMs/5` (`community.ts:585`).
- **Fix:** one canonical threshold in one unit, converted at the boundary.

## W-07 — Medium — consequence too small

- **Evidence [source-verified]:** complaint docks 12 standing (`community.ts#recordNeighbourComplaint`), multiplier `0.95 + standing/1000` (≤0.012 move) and terms 0.001/point; standing absent from `FieldObservation`.
- **Fix:** publish standing and add a calibrated fine/complaint count; paired counterfactual.

## Resolved since the prior audit

- `get_drift_risk` now defaults wind direction from seeded `dailyWeather` rather than a hardcoded 225° (`registry/community.ts:1638-1645`).
- `driftDepositionFactor` and `driftSetbackDistanceM` are continuous and consumed by settlement (`crop-interventions.ts:265-321`).
- `driftComplaintRisk` is continuous in wind/distance/bearing (`community.ts:571-609`), and complaints mutate standing (`crop-interventions.ts:327`).

## Recommended fix order

1. **W-01, W-02** — continuous decision gate and real counterfactual/profit floor.
2. **W-03, W-04** — single geometry authority and consistent centroid.
3. **W-05, W-06, W-07** — perception parity, unit consistency, material consequence.
