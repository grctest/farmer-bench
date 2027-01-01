# Findings and fixes

Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree for `prompts/environmental-prompts/16-wind-drift-downwind-exposure-farmer.md`.

Evidence classes: `source-verified`, `runtime-probed` (seed `wind-drift`), `arithmetic-derivation`. See [verification.md](verification.md) for the raw probe results.

## Severity summary

| ID | Severity | Finding |
|---|---|---|
| F-01 | High | Two live drift tolerances (`0.25` vs `0.35`) — `get_drift_risk` says HOLD while `spray_field` proceeds |
| F-02 | High | Wind-direction convention is inverted between the deposition/label authority and the complaint-risk authority |
| F-03 | High | `get_drift_risk` advertises `bufferM` but dispatch validation rejects it |
| F-04 | High | Setback knee `windMs - 5` uses 5 m/s (11.2 mph) while the drift threshold is 5 mph; setback is flat on 315/365 days |
| F-05 | High | Published counterfactual lens is a generic soil proxy shared by 11 lenses |
| F-06 | Medium | `driftGeometry.nearestTargetDistanceM` reports kilometres under a metre name |
| F-07 | Medium | Forecasts publish wind speed but not wind direction |
| F-08 | Medium | Risk gate/observation use raw `dailyWeather`; observation uses regime-aware weather (`weatherForStateRead`) |
| F-09 | Medium | Setback ignores wind direction entirely |
| F-10 | Medium | Complaint economics are tiny (~$24 NAV, ~1.2 % terms) |
| F-11 | Low/Medium | `driftGeometry` hard-codes `bufferM = 30` and `enablingTool = manage_work_windows` |
| F-12 | Low/Medium | `driftComplaintRisk` is farm-wide (no per-field `locationM`) |
| F-13 | Low | `get_drift_risk` is absent from `lat.md` |
| F-14 | Medium | No regression test covers the `spray_field` drift gate or tolerance parity |

---

## F-01 [High] Two drift tolerances disagree

**Where:** `src/farmbench/engine/community.ts#SPRAY_DRIFT_RISK_TOLERANCE` (0.25, line 1036) and `community.ts#sprayDriftDecision` (line 1040, delegates with 0.25); `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE` (0.35, line 29) and `#sprayDriftDecision` (line 40) used by `src/farmbench/tools/registry/field-work.ts:370` and `src/farmbench/engine/observe-views.ts:5788`.

**Evidence (`runtime-probed`):** day 12 seed `wind-drift` has `risk = 0.281`; `get_drift_risk` returns `HOLD` (tolerance 0.25) while `spray_field` proceeds (tolerance 0.35) and `sprayStop` reports `driftBand.band: moderate`. Over 365 days: `304` > 0.25, `214` > 0.35. `lat.md/compliance-trade.md:49` claims one tolerance; the code has two.

**Fix:** keep one authority. Make `application-constraints.ts#sprayDriftDecision` read `DRIFT_RISK_TOLERANCE` and have `community.ts#sprayDriftDecision` and both call sites use the same constant (or delete `DRIFT_RISK_TOLERANCE` in favour of `SPRAY_DRIFT_RISK_TOLERANCE`). Update `lat.md/compliance-trade.md:49`. Add a test asserting `get_drift_risk(...).sprayDriftDecision.tolerance === sprayStop.driftBand.tolerance`.

## F-02 [High] Wind-direction convention is 180° apart between authorities

**Where:** `src/farmbench/engine/weather.ts#driftDepositionFactor` (line 1725; `bearingDifferenceDeg(targetBearing, windDirectionDeg)`, line 1745) and `src/farmbench/engine/crop-operations.ts:1070` versus `src/farmbench/engine/community.ts#driftComplaintRisk` (`downwindDeg = (windDirectionDeg + 180) % 360`, line 998) and `src/farmbench/engine/application-constraints.ts#windTowardSensitiveFromBearing` (line 79). `src/farmbench/tools/work-order-label-checks.ts:163/414` (`directionDelta`) also uses the opposite side from `driftComplaintRisk`.

**Evidence (`runtime-probed`):** day 29 seed `wind-drift` (`windMs 7`, `dir 7`) — the same `driftGeometry` payload reports `windTowardSensitive: true` and `depositionFactor: 0` for the 0.4 km creek due south.

**Fix:** define one shared helper, e.g. `export function downwindBearingDeg(windDirectionDeg: number)` in `application-constraints.ts`, and use it in `driftDepositionFactor`, `crop-operations.ts` (synthetic target), `driftComplaintRisk`, `windTowardSensitiveFromBearing`, and `work-order-label-checks.ts#directionDelta`. Document the convention in `lat.md/weather.md`. Add a cross-authority test.

## F-03 [High] `get_drift_risk` `bufferM` is rejected at dispatch

**Where:** handler reads `bufferM` (`src/farmbench/tools/registry/community.ts:1968`), description advertises it (`community.ts:1955`), but the provider schema (`docs/reference/tools/community-8.json`) and `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts`) omit it.

**Evidence (`runtime-probed`):** `invokeTool(session, 'get_drift_risk', { cropId: 'corn', bufferM: 60 })` → `VALIDATION_ERROR` (`must NOT have additional properties`). The same schema also exposes unrelated keys (`complaint_id`, `days`, `mode`, `zone_id`, `yearIndex`) and echo-only `windMs`/`windDirectionDeg`.

**Fix:** add `bufferM` (and `cropId`) to the `get_drift_risk` entry in `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts`, regenerate `docs/reference/tools/community-8.json`, and narrow the read-only provider key set for this tool to `{bufferM, cropId, fieldId}` plus echo-only wind args.

## F-04 [High] Setback knee is in m/s while the drift threshold is mph

**Where:** `src/farmbench/engine/weather.ts#driftSetbackDistanceM` returns `Math.round(input.baseBufferM + Math.max(0, input.windMs - 5) * 6)` (line 1770), while `DRIFT_MIN_WIND_MPH = 5` = `DRIFT_MIN_WIND_MS = 2.235` (`src/farmbench/engine/application-constraints.ts:18-23`).

**Evidence (`runtime-probed` + arithmetic):** setback is flat (30 m) for `windMs ∈ [0, 5]`; on seed `wind-drift` only `50/365` days exceed `5 m/s`, while `336/365` exceed the 5 mph complaint threshold.

**Fix:** replace the literal `5` with `DRIFT_MIN_WIND_MS` (or publish a named m/s constant in the same module) and rescale the `* 6` coefficient; document the knee. Regression-test the knee.

## F-05 [High] Profit lens is a generic soil proxy

**Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:864-870`:
```ts
soilLens('wind-drift-downwind-exposure-farmer', 'soil.organicMatterPct + N', FERTILE, DEPLETED, ['sheltered', 'wind-drifted'])
```
`docs/reference/scripted-year-baseline.json:539` records `carefulHash 0f6958855…` / `controlHash f76b4b0f…`, shared by 11 environmental lenses.

**Fix:** replace with a wind/geometry-specific counterfactual (a `fieldLens` patching wind speed and/or neighbour geometry, or a transform that moves the sensitive neighbour downwind on the control arm), then regenerate `docs/reference/scripted-year-baseline.json`. Pin the uniqueness of the careful/control hash in a test.

## F-06 [Medium] `nearestTargetDistanceM` is in km

**Where:** `src/farmbench/engine/observe-views.ts:1125`: `nearestTargetDistanceM: nearest?.distanceKm ?? null`.

**Evidence (`runtime-probed`):** day 1 returns `nearestTargetDistanceM: 0.4` for the 0.4 km creek.

**Fix:** multiply by 1000 and round (or rename the field to `nearestTargetDistanceKm`); update the interface at `:825`.

## F-07 [Medium] Forecast omits wind direction

**Where:** `src/farmbench/engine/weather.ts#WeatherForecast` (line 264) and `src/farmbench/engine/observe-alerts.ts#publishedForecastBand` (line 2406) publish `windMs` only. `DailyWeather.windDirectionDeg` is live but not forecast.

**Fix:** add `windDirectionDeg` as a cyclic interval (or a `quadrant`/`p10/p50/p90` band) to `WeatherForecast`, `publishedForecastBand` and `sprayStop.forecastBand`, so the agent can plan a downwind-away day.

## F-08 [Medium] Observation uses regime-aware wind; gate uses raw wind

**Where:** `observe-views.ts#projectWeatherView` reads `weatherForStateRead` (regime wind multiplier applied — `weather.ts#applyClimateRegime`, wet = 1.2×) while `field-work.ts:372` and `community.ts:1961` call raw `dailyWeather(seed, day)`.

**Fix:** resolve weather through one seeded, regime-aware helper in `get_drift_risk`, the `spray_field` gate and `sprayStop`; pass `state.climate` and `yearIndex`.

## F-09 [Medium] Setback has no direction term

**Where:** `weather.ts#driftSetbackDistanceM` takes only `baseBufferM` and `windMs`.

**Fix:** accept an `alignmentDeg`/`windTowardSensitive` input and scale the widening by `cos²(alignment)`, so an upwind/crosswind spray keeps the base buffer.

## F-10 [Medium] Complaint economics are tiny

**Where:** `src/farmbench/engine/community.ts#complaintStandingDelta` (line 193) with `EVENT_MAGNITUDES.neighbour_drift_complaint = 0.25..0.75` gives ~−6 standing; `src/farmbench/engine/scoring.ts:441` `STANDING_CENTS_PER_POINT = 400` → `-$24` NAV per complaint via `environmentalQualityBreakdown.standingCents`.

**Evidence (`runtime-probed`):** day 17 complaint: standing 50→44, `standingCents 0 → -2400`.

**Fix:** raise the drift complaint magnitude band or `STANDING_CENTS_PER_POINT`, or add escalation across repeated complaints, so a season of drift is a material NAV difference.

## F-11 [Low/Medium] Hard-coded buffer and wrong enabling tool in observation

**Where:** `src/farmbench/engine/observe-views.ts:1091` (`const bufferM = 30`) and `:1133` (`enablingTool: 'manage_work_windows'`).

**Fix:** derive `bufferM` from the product label / `requiredBufferM` and set `enablingTool` to `get_drift_risk`.

## F-12 [Low/Medium] Risk is farm-wide, not field-specific

**Where:** `src/farmbench/engine/community.ts#driftComplaintRisk` uses neighbour `distanceKm`/`bearing` and `sprayedCropId` only, not the field's `locationM`.

**Fix:** pass the field and project neighbours against `publishedFieldWeatherForField(field).locationM`, matching the geometry `applySprayDriftComplaints` already computes.

## F-13 [Low] `get_drift_risk` is undocumented

**Where:** no mention in `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` or `lat.md/community-welfare.md`.

**Fix:** add a short paragraph in `lat.md/community-welfare.md` (or tool-catalog) describing the tool's contract and its `bufferM`/`cropId` arguments.

## F-14 [Medium] No regression test on the gate

**Where:** no test in `tests/` asserts `spray_field` returns `DRIFT_RISK_EXCEEDED`; `tests/unit/w2-spray.test.ts` covers geometry only.

**Fix:** add a fixed-seed test that books a spray on a high-risk day (expect `PRECONDITION_FAILED` / `DRIFT_RISK_EXCEEDED`), proceeds on a low-risk day, and asserts the tolerance parity across `get_drift_risk`, `sprayStop` and `spray_field`.

---

## Resolved since the matching audit (confirmed `source-verified` + `runtime-probed`)

- **W-01** — `sprayDriftDecision` is wired into `spray_field` (`field-work.ts:370`) and observation (`observe-views.ts:5788`); `get_drift_risk` exposes it.
- **W-05** — seeded-wind defaults are live (`dailyWeather(seed, day)` in the gate and the risk tool; probe day 1 = 2.5 m/s, day 17 = 10.5 m/s).
- **W-06** — `MPH_PER_MS` / `windMphFromMs` are live in `work-order-label-checks.ts` (2.2369362920544) and `events.ts`.

## Notes

- This pass replaces the prior static-only report. `prior/` and `probes/` were not touched.
- Probe scripts were written under `/tmp` and invoked the public dispatcher (`createSession` + `invokeTool`) and exported engine seams; no repository file outside this report folder was modified.


---

## Implementation status (2026-12-30)

All findings are implemented at the root cause. Targeted verification used the new
`tests/unit/engine/wind-drift-readiness.test.ts` plus the existing drift-focused
files listed below; no full test suite or golden regeneration was run.

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE` (now 0.25 and the single authority), `#sprayDriftDecision`; `src/farmbench/engine/community.ts#SPRAY_DRIFT_RISK_TOLERANCE` re-exports it; `get_drift_risk`, `spray_field` gate and `observe-views` all read it | `bun test tests/unit/engine/wind-drift-readiness.test.ts` — tolerance parity + `spray_field` hold (7 pass) |
| F-02 | High | Implemented and verified | `application-constraints.ts#downwindBearingDeg` / `#bearingAlignmentDeg`; `weather.ts#driftDepositionFactor`; `crop-operations.ts` synthetic downwind target; `crop-interventions.ts#sprayDriftGeometryForField`; `community.ts#driftComplaintRisk`; `bees.ts#beeDriftExposureFactor`; `work-order-label-checks.ts` (via `applicationConditionsFromGeometry`) | `wind-drift-readiness.test.ts` cross-authority downwind test; `workers-neighbour-farmer.test.ts` 20/20; `enh-slice-17b.test.ts` 13/13 |
| F-03 | High | Implemented and verified | `src/farmbench/tools/registry/community.ts` explicit `get_drift_risk` `inputSchema`; `src/farmbench/tools/input-schema-fallbacks.ts` `TOOL_ARG_KEYS_BY_NAME.get_drift_risk`; `docs/reference/tools/community-8.json` regenerated via `bun run docs:tools` | `wind-drift-readiness.test.ts` validates `{cropId, bufferM:60}` accepted and `complaint_id` rejected; `complaint-record-authority.test.ts` 11/11 |
| F-04 | High | Implemented and verified | `src/farmbench/engine/weather.ts#driftSetbackDistanceM` knee now `DRIFT_MIN_WIND_MS` (`DRIFT_SETBACK_WIDENING_M_PER_MS` exported); `DRIFT_DEFAULT_BUFFER_M` exported | `wind-drift-readiness.test.ts` knee-at-threshold and widening assertions |
| F-05 | High | Implemented (baseline hash intentionally pending regeneration) | `src/farmbench/runner/lifecycle-drivers-environmental.ts#windDriftLens` replaces the `soilLens` proxy; prices field location × meteorological wind × neighbour distance through `driftDepositionFactor` on identical soil | `bun test tests/unit/engine/wind-drift-readiness.test.ts`; the committed `docs/reference/scripted-year-baseline.json` still carries the old shared hash and was not regenerated per the run directive (recorded in verification.md) |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts#driftGeometryReadout` returns `Math.round(distanceKm * 1000)` for `nearestTargetDistanceM` | `wind-drift-readiness.test.ts` metres assertion |
| F-07 | Medium | Implemented and verified | `weather.ts#WeatherForecast` and `#forecastWeatherWithConfidence` now publish `windDirectionDeg`; `observe-alerts.ts#publishedForecastBand` publishes the band (also inside `sprayStop.forecastBand`) | `wind-drift-readiness.test.ts` forecast direction band |
| F-08 | Medium | Implemented and verified | `get_drift_risk`, `spray_field` gate, `sprayDecisionWeather`, `sprayDriftGeometryForField` now resolve through `weatherForStateRead` with `state.climate` and `yearIndex`; observation already did | `enh-slice-17.test.ts` `get_drift_risk wind authority` 2/2 (updated to the shared resolver) |
| F-09 | Medium | Implemented and verified | `weather.ts#driftSetbackDistanceM` accepts `alignmentDeg` and scales widening by `cos²(alignment)` (zero at ≥90°); passed by `driftGeometryReadout`, `sprayDriftGeometryForField`, `sprayPassGeometry` | `wind-drift-readiness.test.ts` 0° > 90° = base |
| F-10 | Medium | Implemented and verified | `src/farmbench/engine/events-breadth.ts` drift complaint band raised to `0.75..1.5`; `community.ts#DRIFT_COMPLAINT_REPEAT_ESCALATION = 0.5` applied per prior spray complaint | `workers-neighbour-farmer.test.ts` 20/20; `complaint-record-authority.test.ts` 11/11 |
| F-11 | Low/Medium | Implemented and verified | `observe-views.ts#driftGeometryReadout` derives `bufferM` from the field crop's label buffer (fallback `DRIFT_DEFAULT_BUFFER_M`) and sets `enablingTool: 'get_drift_risk'`; `sprayStop.driftBand`/`driftDecision` point at `get_drift_risk` | `wind-drift-readiness.test.ts` enabling-tool assertion |
| F-12 | Low/Medium | Implemented and verified | `community.ts#neighbourDriftGeometry` is the one neighbour projection used by `driftComplaintRisk` and `applySprayDriftComplaints`; risk accepts the field source point from `get_drift_risk`, `spray_field`, `sprayStop` and settlement | `wind-drift-readiness.test.ts`; `complaint-record-authority.test.ts` 11/11; `workers-neighbour-farmer.test.ts` 20/20 |
| F-13 | Low | Implemented and verified | `lat.md/weather.md`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md`, `lat.md/tool-catalog.md` document `get_drift_risk`, the 0.25 tolerance, the meteorological ("from") convention, the new knee/alignment and the forecast direction band | Documentation updated against the symbols above |
| F-14 | Medium | Implemented and verified | `tests/unit/engine/wind-drift-readiness.test.ts` pins gate hold, tolerance parity, direction agreement, setback knee/alignment, provider schema, forecast direction band and metre units | `bun test tests/unit/engine/wind-drift-readiness.test.ts` — 7/7 pass |

### Stage-level gaps also closed

- **Nearest-only deposition readout (03):** `driftGeometryReadout` now reports the most-aligned exposed neighbour for `depositionFactor` / `windTowardSensitive` while keeping the nearest target distance in metres.
- **Pre-spray advisory surface (06):** `sprayStop.driftBand` and `driftDecision` name `get_drift_risk` as the mitigation lever.
- **Repeated-drift storytelling (06):** repeated spray complaints at one neighbour escalate magnitude instead of staying flat.

### Intentional value changes (not regenerated)

- Drift tolerance is now the single published `0.25` (was `0.35` in the gate/observation); days with risk in `(0.25, 0.35]` now hold.
- The setback knee moved from `windMs - 5` to `windMs - DRIFT_MIN_WIND_MS`, widening on ~336/365 seed days instead of ~50.
- Meteorological wind direction now means "from"; seeded complaint rolls against neighbour bearings change accordingly.
- The wind-drift counterfactual now produces a lens-specific hash; `docs/reference/scripted-year-baseline.json` needs a future `reference:year` regeneration, intentionally not run here.
