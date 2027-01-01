# Verification

Re-derived on 2026-12-28 against the current `src/` and `lat.md/` tree.

Evidence classes used:

- `source-verified` — file/symbol read in the current tree, export and call sites inspected.
- `runtime-probed` — fixed-seed dispatcher or engine call executed in this pass (seed `wind-drift`).
- `arithmetic-derivation` — counts derived from probed outputs.

## 1. Source symbol anchors (prompt §4)

| Anchor | File present | Symbol present | Exported | Call sites beyond declaration |
|---|---|---|---|---|
| `src/farmbench/engine/weather.ts#driftSetbackDistanceM` | yes | yes | yes | 3 (`crop-operations`, `crop-interventions`, `observe-views`) |
| `src/farmbench/engine/weather.ts#driftDepositionFactor` | yes | yes | yes | 3 (`crop-operations`, `crop-interventions`, `bees`) |
| `src/farmbench/engine/application-constraints.ts#DRIFT_MIN_WIND_MPH` | yes | yes | yes | 5+ (`driftOffTarget`, `complaintLikely`, public exports) |
| `src/farmbench/engine/application-constraints.ts#driftOffTarget` | yes | yes | yes | 2 (`checkApplicationLabel` paths) |
| `src/farmbench/engine/application-constraints.ts#complaintLikely` | yes | yes | yes | 1+ |
| `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` | yes | yes | yes | 3 (`crop-operations`, `spray-ticket-terms`, tests) |
| `src/farmbench/engine/community.ts#driftComplaintRisk` | yes | yes | yes | 6 (`get_drift_risk`, `recordDriftComplaint*`, gate, observation) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 30+ |
| `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` | yes | yes | yes | 2 (`field-work`, `observe-views`) + `community.ts` wrapper |
| `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE` | yes | yes | yes | 1 (inside `sprayDriftDecision`) |
| `src/farmbench/engine/application-constraints.ts#MPH_PER_MS` | yes | yes | yes | 3 (`DRIFT_MIN_WIND_MS`, `windMphFromMs`, `events.ts`) |
| `src/farmbench/engine/application-constraints.ts#windMphFromMs` | yes | yes | yes | 1+ (`events.ts`) |
| `src/farmbench/engine/community.ts#SPRAY_DRIFT_RISK_TOLERANCE` | yes | yes | yes | 1 (community wrapper) |

## 2. Source files cited

All present: `application-constraints.ts`, `community.ts`, `crop-interventions.ts`, `observe-views.ts`, `observe.ts`, `weather.ts`, `tools/registry/field-work.ts`. Also inspected: `crop-operations.ts`, `work-order-label-checks.ts`, `scoring.ts`, `spray-ticket-terms.ts`, `observe-alerts.ts`, `runner/lifecycle-drivers-environmental.ts`, `tools/registry/community.ts`, `tools/registry/observability.ts`, `tools/input-schema-fallbacks.ts`.

## 3. `lat.md` references (prompt §1)

| Reference | Resolved |
|---|---|
| `lat.md/weather.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `README.md` | yes |

## 4. Fixed-seed dispatcher probes (`runtime-probed`)

All probes used `createRun({ seed: 'wind-drift', catalog })` + `createSession` + `invokeTool` from `src/farmbench/runner/dispatcher.ts`, or the exported engine seams directly, from scripts in `/tmp`.

### 4.1 Orientation

```
get_observation -> weather.windMs = 2.5, weather.windDirectionDeg = 206
fields[0].sprayStop = {
  workWindowStatus: "open",
  driftBand: { risk: 0.229, tolerance: 0.35, band: "moderate", requiredBufferM: 0 },
  forecastBand.windMs = { p10: 9.2, p50: 9.3, p90: 9.4 }   // no direction
}
get_field_status -> fields[0].driftGeometry = {
  windMs: 2.5, windDirectionDeg: 206, bufferM: 30, setbackM: 30,
  nearestTargetDistanceM: 0.4,           // <-- kilometres under an M name
  depositionFactor: 0.339, windTowardSensitive: false,
  enablingTool: "manage_work_windows"
}
get_drift_risk({ cropId: "corn" }) -> driftComplaintRisk 0.229,
  sprayDriftDecision { decision: "PROCEED", tolerance: 0.25, risk: 0.229 },
  neighbours[7] with distanceKm + bearing
```

### 4.2 Setback wind sweep (`driftSetbackDistanceM`, base 30)

| windMs | 0 | 2 | 4.47 | 4.48 | 5 | 8 | 10.5 | 12 |
|---|---|---|---|---|---|---|---|---|
| setbackM | 30 | 30 | 30 | 30 | 30 | 48 | 63 | 72 |

Year count (seed `wind-drift`): `50/365` days above 5 m/s; `336/365` days above `DRIFT_MIN_WIND_MS` (2.235 m/s).

### 4.3 Deposition / direction flip (day 29, `windMs 7`, `dir 7`)

```
driftGeometry = { windMs: 7, windDirectionDeg: 7, setbackM: 42,
  nearestTargetDistanceM: 0.4, depositionFactor: 0,
  windTowardSensitive: true }
get_drift_risk -> risk 0.748, decision HOLD
```

Same payload, same target: `windTowardSensitive: true` with `depositionFactor: 0`.

### 4.4 Spray decision

```
day 17 (windMs 10.5, dir 108):
  spray_field({ fieldId: F-001, productId: herbicide-broadleaf, rateLPerAcre: 1.5 })
  -> PRECONDITION_FAILED { code: "DRIFT_RISK_EXCEEDED", risk: 0.594, tolerance: 0.35,
       enablingTool: "get_drift_risk" }

day 12 (windMs 4.8, dir 277):
  driftComplaintRisk = 0.281
  get_drift_risk -> HOLD (tolerance 0.25)
  spray_field    -> proceeds (tolerance 0.35)
```

Days above each tolerance across the year: `>0.25: 304`, `>0.35: 214`.

### 4.5 `get_drift_risk` buffer argument

```
get_drift_risk({ cropId: "corn", bufferM: 60 })
  -> VALIDATION_ERROR rejected
     issues: [{ path: "", message: "must NOT have additional properties" }]
provider schema input keys:
  complaint_id, crop_id, days, field_id, fromDay, limit, mode, toDay,
  windDirectionDeg, windMs, yearIndex, zone_id     // no bufferM
```

### 4.6 Consequence (day 17 completed spray)

```
before: neighbour-orchard complaints 0, standing 50
after : neighbour-orchard complaints 1, standing 44
notice: "Orchard Ridge reported spray drift from F-001"
environmentalQualityBreakdown.standingCents: 0 -> -2400
totalCents: -2,900,182 -> -2,902,582
```

## 5. Unit tests (`runtime-probed`)

| File | Result |
|---|---|
| `tests/unit/engine/complaint-record-authority.test.ts` | 11 pass, 0 fail |
| `tests/unit/entity-readiness/workers-neighbour-farmer.test.ts` | 20 pass, 0 fail |
| `tests/unit/engine/enh-slice-17b.test.ts` | 13 pass, 0 fail |
| `tests/unit/w2-spray.test.ts` | 17 pass, 1 fail (weed-ladder charge assertion; unrelated to drift) |
| `tests/unit/engine/enh-slice-17.test.ts` | 16 pass, 1 fail (certification audit; unrelated) |
| `tests/unit/engine/agronomy-environment-depth.test.ts` | 27 pass, 2 fail (zones / flowering-heat timeout; unrelated) |

No drift-related test failure was observed.

## 6. Summary

- Anchors checked: 13 / 13 resolved, 0 missing, 0 unexported, 0 zero-caller.
- `lat.md` references unresolved: 0.
- Drift-specific runtime probes: 7 successful, 1 expected boundary rejection (`bufferM`).
- Drift-specific test failures: 0.


---

## 7. Implementation verification (2026-12-30)

All targeted commands were run from the repo root. No full suite, golden update or
reference-year regeneration was run per the run directive.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/wind-drift-readiness.test.ts` | **7 pass, 0 fail** — tolerance parity, cross-authority downwind agreement, setback knee × alignment, forecast direction band, `get_drift_risk` schema (`bufferM` admitted, unrelated key rejected), metre units + `get_drift_risk` enabling hint, `spray_field` high-risk hold |
| `bun test tests/unit/engine/complaint-record-authority.test.ts` | **11 pass, 0 fail** — drift risk buffer mitigation and `get_drift_risk` handler |
| `bun test tests/unit/engine/enh-slice-17.test.ts -t "get_drift_risk wind authority"` | **2 pass, 0 fail** — updated to the shared regime-aware weather resolver |
| `bun test tests/unit/entity-readiness/workers-neighbour-farmer.test.ts` | **20 pass, 0 fail** — neighbour exposure/complaint chain after the direction-convention and escalation updates |
| `bun test tests/unit/engine/enh-slice-17b.test.ts` | **13 pass, 0 fail** — unknown/upwind alignment and complaint reputation mirror |
| `bun run docs:tools` | wrote 530 tool schemas; `community-8.json` now publishes `bufferM`, `buffer_m`, `cropId`, `crop_id`, `crop`, `fieldId`, `field_id`, `windMs`, `windDirectionDeg` for `get_drift_risk` |
| `bunx biome check` on all touched source/test files | passes after `biome format --write` on touched files (remaining warnings are pre-existing in untouched lines) |

### Solved findings

- F-01 tolerance unified at 0.25 (`application-constraints.ts#DRIFT_RISK_TOLERANCE`; `community.ts#SPRAY_DRIFT_RISK_TOLERANCE` aliases it).
- F-02 meteorological ("from") convention unified through `downwindBearingDeg` / `bearingAlignmentDeg`.
- F-03 `get_drift_risk` has a closed provider schema with `bufferM` and no unrelated audience keys.
- F-04 setback knee is `DRIFT_MIN_WIND_MS`.
- F-05 wind-drift counterfactual lens replaces the soil proxy (baseline hash regeneration intentionally deferred).
- F-06 `nearestTargetDistanceM` is in metres.
- F-07 forecasts publish `windDirectionDeg` bands.
- F-08 `get_drift_risk`, `spray_field` and settlement geometry resolve through `weatherForStateRead`.
- F-09 setback scales with downwind alignment.
- F-10 drift complaint band raised and repeated spray complaints escalate.
- F-11 `driftGeometry` buffer derives from the crop label and enabling tool is `get_drift_risk`.
- F-12 shared `neighbourDriftGeometry` projection is used by risk and settlement.
- F-13 `lat.md` docs updated.
- F-14 regression test file added.

### Not regenerated / intentional value changes

- `docs/reference/scripted-year-baseline.json` was not regenerated; the wind-drift lens now yields its own hash and needs a future `bun run reference:year` pass.
- Golden/reference hashes were not touched.
