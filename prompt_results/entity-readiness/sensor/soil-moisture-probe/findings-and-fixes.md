# Findings and fixes: soil-moisture probe

Evidence: **source-verified**. No runtime probe, no tests, no live model provider. Severity ranking per the prompt: Critical / High / Medium / Low.

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | F-01 |
| Medium | 1 | F-02 |
| Low | 3 | F-03, F-04, F-05 |

---

## F-01 (High) — Free exact soil moisture defeats the paid-noise premise and the "hidden truth" contract

- **Where:** `src/farmbench/tools/registry/observe.ts#get_fields` (`:398` publishes `soil: { waterMm: soil.waterMm }`); `src/farmbench/engine/observe-views.ts#projectFieldBlocks` (`:3340` publishes `soilWaterMm: field.soil.waterMm` into `get_observation` via `:4529`); `src/farmbench/tools/registry/observe.ts#get_observation` (`:313–362`, order 0, phase `'*'`, read-only). Contract source: `lat.md/land-water.md` ("the exact hidden moisture is never published") and `src/farmbench/engine/sensor-irrigation.ts` header (`:1–7`).
- **Why it matters:** the probe's entire advertised value is that an agent pays `24,000` cents + `1.5` owner-hours for a *better estimate* of root-zone moisture. Both free, always-available read tools publish the exact `field.soil.waterMm` that the noisy advice adds error to. An agent can ignore `schedule_irrigation`'s advice and irrigate optimally from `get_fields`, so the advertised capability is economically dead and materially misleading. This is a trust-boundary/oracle leak, not a cosmetic issue.
- **Exact fix:** stop publishing raw `field.soil.waterMm` from the public observation/field-read surface. In `tools/registry/observe.ts#get_fields`, replace `waterMm: soil.waterMm` with a bounded, state-derived band (e.g. a coarse WFPS bucket or `soilWaterBand`) labelled with `ADVISORY_PROJECTION_BASIS` / `settlementInput: false`; in `engine/observe-views.ts#projectFieldBlocks`, replace `soilWaterMm: field.soil.waterMm` with the same derived band. Keep the per-zone `soilWaterMm` projection behind the same label. Make `sensorIrrigationAdvice` the authoritative agent-facing moisture read, and update the `get_fields` description (`:371`) which currently promises "operational soil moisture".
- **Positive regression scenario:** with an active probe, the agent's best moisture estimate is a band whose width shrinks to the published `0.62` multiplier; buying the probe measurably tightens the band and improves the chosen `advisedMm`.
- **Negative regression scenario:** without a probe, no tool returns exact `waterMm`; the band stays at the `BASE_MOISTURE_ERROR_MM = 12` width, and a forged caller moisture value cannot be settled (`WATER_CALLER_INPUT_HANDLING.moisture_reading_mm = 'advisory'`).

## F-02 (Medium) — Drift and recalibration fidelity apply only to irrigation advice, not scouting/weather/market reads

- **Where:** `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`:189–236`) normalizes published multiplier × drift × accuracy; `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (`:203–220`) multiplies the static catalog `noiseMultiplier` only. Live callers of the static path: `tools/registry/info-economy.ts#scout_field_visit` (`:679`), `#run_strip_trial` (`:982`), `tools/registry/observe.ts` (`weatherSensorMultiplier`, `:540`), `tools/registry/info-advice.ts` (`:547`), `tools/registry/field-work.ts` (`scoutingSensorMultiplier`, `:848`).
- **Why it matters:** one installed probe presents two different fidelities — a drifted probe widens irrigation advice but still looks factory-fresh to moisture scouting, weather and market reads. The priced `recalibrate_sensor` fee therefore buys fidelity in only one lane, so the same hardware is inconsistently modelled and the agent is materially misled about what it purchased. Carried forward from the prior audit's F-01; still open in current source.
- **Exact fix:** move the drift/accuracy normalization into `info-sensors.ts#sensorNoiseMultiplier` (make it accept the `state.sensors` seam and reuse the published-multiplier + `clampUnit` + `accuracyFactor` + `serviceNoise` math), then have `sensor-irrigation.ts#moistureNoiseMultiplier` delegate to it so there is one authority. Route all five callers above through that single helper, passing the persisted `state.sensors` rather than `info.sensors`.
- **Positive regression scenario:** after `N` nights of `SENSOR_DRIFT_ACCRUAL_PER_DAY`, both the irrigation band and the moisture-scouting band widen to the same drifted multiplier.
- **Negative regression scenario:** after a paid recalibration, both bands return to the catalog `0.62` baseline; no band ever falls below the `0.15` floor.

## F-03 (Low) — `get_sensors` over-advertises and hides drift/accuracy

- **Where:** `src/farmbench/tools/registry/info-economy.ts#get_sensors` (`:434–435` description promises "the current observation-noise multiplier by focus"; handler `:436–464` returns only `sensors`, `expired`, `catalogue`, `catalogAuthority`, `residualBySensorId`). `recalibrate_sensor` names `get_sensors` as its enabling tool (`tools/registry/machinery-repair.ts:677/:692`), but the read does not surface `drift`/`accuracy` from `state.sensors`.
- **Why it matters:** an agent following the advertised enabling tool cannot see which probe drifted or what band is currently active; the promised by-focus multiplier is absent. Material but localized agent friction and description/schema drift.
- **Exact fix:** add `noiseMultiplierByFocus` to the `get_sensors` result, computed from `sensor-irrigation.ts#moistureNoiseMultiplier` (moisture) and `info-sensors.ts#scoutingSensorMultiplier`/`weatherSensorMultiplier`; merge `drift`/`accuracy`/`active` from `state.sensors` into each row keyed by sensor id. If that is not desired, correct the description at `:434–435` and point the enabling hint at the Night `SENSOR_DRIFT_DUE` notice instead.
- **Positive regression scenario:** after a drift notice, `get_sensors` shows the drifted probe, its widened band by focus, and `recalibrate_sensor` resolves the same id.
- **Negative regression scenario:** a fresh probe shows `drift: 0`, `accuracy: 0.38`, band `0.62`; no advertised field is missing from the result.

## F-04 (Low) — `createInstalledSensor` field-existence guard has no live caller

- **Where:** `src/farmbench/engine/info-sensors.ts#createInstalledSensor` (`:147–171`) and `#sensorAppliesToField` (`:135–144`, the `farm.fields.some(...)` branch at `:143`); sole call site `tools/registry/info-economy.ts#buy_sensor` (`:385–392`) passes no `farm`; the tool's manual field check is `:316–327`.
- **Why it matters:** the engine helper cannot, on its own, reject an unknown field for a field-scoped device — it relies entirely on the tool's duplicate check. Any future direct engine caller could bind a probe to a non-existent field. A helper/gate with no live caller is not an implemented loop (prompt §3).
- **Exact fix:** pass `farm: state` to `createInstalledSensor` in `buy_sensor` (`:385–392`) so `sensorAppliesToField`'s existence branch is live; keep the tool's `UNKNOWN_FIELD` check as defense-in-depth or remove it in favour of the engine guard and translate the thrown `RangeError` to the registered code.
- **Positive regression scenario:** a direct `createInstalledSensor({ sensorId: 'soil_moisture_probe', fieldId: 'NOPE', farm })` throws "requires a valid field assignment".
- **Negative regression scenario:** a valid field id still installs and persists the binding; farm-wide devices (`coverageAcres === null`) remain unscoped.

## F-05 (Low) — `sensorResidualCents` kind→catalog mapping is not one-to-one

- **Where:** `src/farmbench/engine/info-sensors.ts#sensorResidualCents` (`:272–284`): `soil_moisture`/`field_sensor`→`rain_gauge`, `imagery`→`market_terminal`; fallback consumer `scoring.ts#sensorCapitalCents` (`:366–379`).
- **Why it matters:** the residual valuation is deliberately conservative (never above purchase cost) and is correct for `soil_probe` (→ `soil_moisture_probe`, 24,000c = purchase price), but a hand-written kind map can drift from `SENSOR_CATALOG` and does not identify the installed device. Reached only for records whose `sensorId` has no catalog definition.
- **Exact fix:** derive the residual from `SENSOR_BY_ID.get(sensorId)?.costCents ?? 0` (one authority) instead of a second literal kind map; if a conservative floor is required for unknown ids, name it as a published constant with provenance. Keep `scoring.ts#sensorCapitalCents` preferring catalog-by-sensorId.
- **Positive regression scenario:** a yield-monitor record with a known `sensorId` values at the yield-monitor catalog cost; probe values at 24,000c.
- **Negative regression scenario:** no residual ever exceeds the paid catalog purchase cost; an unknown id contributes zero.

---

## Resolved since prior audit (do not re-report as open)

Source-verified against current code; these were open or noted caveats in the matching/prior audit and are now resolved:

1. **SM-01** — published `0.62` band reaches advice: `publishedSensorNoiseMultiplier` consumed at `sensor-irrigation.ts:215` (advice) and `:352` (recalibration).
2. **SMP-01** — expired probes no longer reach the band: `sensorExpired` at `sensor-irrigation.ts:205`; NAV zeroes expired at `scoring.ts:378`.
3. **SMP-02** — drift reaches the band: `sensor-irrigation.ts:220–232`, accrued nightly by `machinery-system.ts:682`, recovered by `recalibrate_sensor`.
4. **SMP-03** — quantity stacking: `buy_sensor` rejects `quantity > 1` with `DUPLICATE_SENSOR` (`info-economy.ts:346`), so a single call cannot stack identical probes.
5. **Catalog identity & price authoritative** — `sensorDefinition` + `sensor.costCents`; no caller price accepted.
6. **NAV counted once** — `sensorResidualCents('soil_probe')` = 24,000c in `computeNav` via `sensorCapitalCents` (`scoring.ts:817/853`).
7. **Field existence validated before cash** — `info-economy.ts:316–327` precedes `payCash` at `:393`.
8. **Night drift caller live** — `machinery-system.ts:682`; **recalibration tool registered** — `machinery-repair.ts:649–733` (single entry).

Not resolved (carried forward): prior F-01 → F-02 (Medium), prior F-02 → F-05 (Low). New: F-01 (High), F-03, F-04 (Low).

## Scope notes (not findings)

- No `sell_sensor`/sensor-resale or reassignment seam exists; `automation-assets.ts:761–762` publishes `sensorResale: false`, `sensorReassignment: false`. Documented as intentional in `lat.md/scheduler.md`; excluded from findings.
- No fixed-seed 365-day dispatcher probe was run per operator instruction; runtime repeatability/economics are not claimed.
