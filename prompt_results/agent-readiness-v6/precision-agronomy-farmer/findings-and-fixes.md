# Findings and fixes

Re-derived from the current tree on 2026-12-28 for `prompts/scenario-prompts/08-precision-agronomy-farmer.md`. All claims are **source-verified**; no runtime probe was authorized or executed. Prior finding IDs (F08-01, F08-02, PA-03) are retained as leads and re-confirmed.

| Id | Severity | Status | Summary |
|---|---|---|---|
| F08-01 | High | open (retained) | A 1-year strip trial cannot produce a variety decision inside the 365-day horizon |
| PA-03 | High | open (retained) | Unverified 0.5–1.5 caller VRI multipliers mint effective water |
| PA6-01 | High | new | `variable_rate_apply` plans are never consumed by `fertilise_field` |
| PA6-02 | High | new | Free `get_field_status` publishes exact soil truth, making paid soil information redundant |
| F08-02 | High | partially open (retained) | Sensor/subscription noise is advisory and not priced into settlement |
| PA6-03 | Medium | new | Imagery prescription is field-wide, not per-zone; `NO_MANAGEMENT_ZONES` unreachable |
| PA6-04 | Medium | new | `install_wildlife_control` unreachable without a scout; rejection is non-actionable |
| PA6-05 | Medium | new | `release_beneficials` double-charges when consuming a `beneficial:*` lot |
| PA6-06 | Medium | new | `get_value_of_information` performs no value-of-information arithmetic |
| PA6-07 | Low | new | `sensorResidualCents` fallback map misses `market_terminal` and under-prices `field_sensor` |
| PA6-08 | Low | new | Precision-grid `soil_test` writes management zones before the lab result is available; work-order description contradicts auto-binding |

---

## F08-01 — High (retained): a 1-year strip trial can never yield a decision in the horizon

**Evidence:** `src/farmbench/engine/strip-trials.ts#stripTrialEstimate` sets `confidence` to `low` for 1 completed year, `moderate` for 2, `high` only for 3 years (and SE < 0.5·|mean|). `src/farmbench/engine/strip-trials.ts#stripTrialVarietyDecision` returns `null` unless `confidence === 'high'`. `STRIP_TRIAL_MIN_YEARS = 1`, and `stripTrialYearReady` now acknowledges the start-year result at day ≥ 300, so a 1-year trial started early does produce one visible result — but never a decision. `durationYears` 2–3 cannot reach the required years inside a 365-day horizon. `trialYearResult` also draws yield from a hash and catalog `variety.yieldPotentialFactor`, not the field's real stand, and `state.stripTrials[].varietyId` has no consumer in planting. (source-verified)

**Fix:** In `stripTrialVarietyDecision`, add an explicit single-season decision band (e.g. `basis: 'strip_trial_single_season'`) when one completed year's 80% interval excludes zero; or make the estimate decision-usable at `confidence: 'low'` with a published advisory flag, and consume the chosen `varietyId` in `createZonedPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts`). Also decide whether `trialYearResult` should read the actual field crop/harvest outcome rather than a synthetic base yield.

**Positive regression:** start a 1-year trial on day 1, advance to day 300, call `get_trial_results` → a recommendation/decision is published and the next season's planting can select that `varietyId`. **Negative regression:** a trial whose 80% interval straddles zero must still return no recommendation.

---

## PA-03 — High (retained): VRI caller multipliers mint effective water

**Evidence:** `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` accepts any factor in `[0.5, 1.5]` with no cross-zone budget or verification; `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation` sets each zone `effectiveMm = appliedMm * factor`; `src/farmbench/engine/water-rights.ts` (line ~1890) computes the acreage-weighted mean of these and uses it as effective water while water-right volume, rights `usedMl` and energy cost are computed from `appliedMm` alone. Setting every zone to 1.5 therefore yields 1.5× effective water for one pumped volume. (source-verified arithmetic; no runtime probe)

**Fix:** In `settleVariableIrrigation`/`water-rights.ts`, normalise the acreage-weighted mean factor to `≤ 1` (or charge the pumped/energy volume at the weighted effective depth), and require each VRI rate to be derived from a fresh reading/prescription (`imagery`/`soil_test`) with provenance on the `variableIrrigation` record.

**Positive regression:** setting every zone to 1.5 yields `effectiveMm ≤ appliedMm` (or cost scales with 1.5× volume). **Negative regression:** an unverified factor outside the reading-derived range is rejected or clamped to 1.

---

## PA6-01 — High (new): VRA plans are inert to `fertilise_field`

**Evidence:** `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply` persists fertilizer lines with `status: 'applied'` and writes `zoneApplicationLogs`. `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` filters `line.status === 'planned'` (line ~1489) and reduces them to a single field-weighted mean via `src/farmbench/engine/soil-variable-rate.ts#prescriptionRatePerAcre`, with no zone-scoped lookup. A `fertilise_field` call with no explicit rate after a VRA apply therefore cannot see the applied plan; even a planned plan is flattened to one mean rate rather than the requested zone's rate. (source-verified)

**Fix:** In `createFertilizerWorkOrder`, when `zoneId` is supplied, look up the zone's own `applied` (or latest) prescription rate for that product and use it directly (and record the matching `prescriptionIds`); or keep VRA plans `planned` until a work order consumes them. Update the tool descriptions to match the real status lifecycle.

**Positive regression:** `variable_rate_apply` zone A 40 lb/ac and zone B 10 lb/ac, then `fertilise_field` zone A with no rate → work order rate = 40. **Negative regression:** a zone with no prescription and no explicit rate → `VALIDATION_ERROR`, no product consumed.

---

## PA6-02 — High (new): free `get_field_status` publishes exact soil truth

**Evidence:** `src/farmbench/tools/registry/observability.ts` (`getFieldStatus`, returns around lines 620–660) publishes `soilWaterMm`, `soil.nitrogenKgHa`, `soil.phosphorusKgHa`, `soil.potassiumKgHa`, `soil.ph`, `soil.organicMatterPct` and `waterFilledPoreSpace` directly from `field.soil`. The paid `soil_test` (1,500¢/composite), nutrient/moisture `scout_field_visit` and `order_imagery` are priced to reveal exactly these values (or noise around them). (source-verified)

**Fix:** Publish a banded/advisory soil read unless a current-year test verifies the value; gate exact per-zone analytes behind precision-grid results (and expose an `advisoryBands` summary otherwise). At minimum stop returning exact `phosphorusKgHa`/`potassiumKgHa`/`ph`/`nitrogenKgHa`/`waterMm` before a soil test.

**Positive regression:** on a fresh field, `get_field_status` returns only bands/`verified:false`; after a completed soil test, the measured analytes are shown. **Negative regression:** a response never contains an unverified exact analyte value.

---

## F08-02 — High (retained, partially open): information fidelity is not priced into settlement

**Evidence:** `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`, `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier` and `#adviceSubscriptionMultiplier` reduce only reported observation noise (scouting, advice, imagery error, strip-trial plot noise). No yield, pest-loss, ledger or NAV settlement consumes those multipliers; the sole settlement-facing path is `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` (soil probe) → `schedule_irrigation` advised mm. `get_value_of_information` cannot compute a return. (source-verified)

**Fix:** Either (a) connect fidelity to a settlement input (e.g. scouting precision reduces the pest-loss band used by `pestSettlementEconomics`, or a verified soil-grid shrinks the nitrate-credit uncertainty used by `settleSoilTestNitrateCredits`), or (b) explicitly publish `settlementEffect: 'none'` on `get_sensors`/`get_subscriptions`/`get_value_of_information` and stop framing them as priced yield information.

**Positive regression:** on paired fixed seeds, installing a soil probe changes a settlement figure (e.g. advised irrigation mm or nitrate credit) relative to the no-sensor arm. **Negative regression:** without a sensor, the baseline settlement is unchanged.

---

## PA6-03 — Medium (new): imagery prescription is uniform and the zone guard is unreachable

**Evidence:** `src/farmbench/engine/imagery.ts#imageryAdvice` returns a single field-wide `irrigationFactor`; `#applyImageryPrescription` applies that one factor to every zone. Its `NO_MANAGEMENT_ZONES` branch chooses `managementZones?.length ? managementZones : field.zones`, and `src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField` gives every opening field 2 `zones`, so the guard never fires on a standard opening field. (source-verified)

**Fix:** derive per-zone factors from per-zone imagery/soil readings; check the `managementZones` seam specifically for the precision-grid path so `NO_MANAGEMENT_ZONES` is reachable, and keep it pointing at `soil_test` with `samplingMode:'precision_grid'`.

**Positive regression:** an imagery order whose zones have different moisture produces different zone factors. **Negative regression:** on a field with no management zones, `apply_imagery_prescription` returns `NO_MANAGEMENT_ZONES` with the `soil_test` enabling args.

---

## PA6-04 — Medium (new): `install_wildlife_control` is unreachable without a prior scout

**Evidence:** `src/farmbench/tools/registry/wildlife.ts` defaults `requireEconomicPayback: input['advisoryOnly'] !== true`. In `src/farmbench/engine/wildlife.ts#installWildlifeControl`, when `field.wildlife` is undefined, observations are undefined, `#targetObservedPressure` returns 0 and `#wildlifeTreatmentDecision` returns `treat: false`, so the purchase fails with `BELOW_ECONOMIC_THRESHOLD` and no `enablingTool`. The engine docs say "scouting or installing a control creates the seam". (source-verified)

**Fix:** when the seam is absent, return `ENABLING_TOOL_REQUIRED` with `enablingTool: 'scout_wildlife'` (so the retry path is actionable), or allow install with a `scout_first` warning. Include `enablingTool` in the `BELOW_ECONOMIC_THRESHOLD` rejection.

**Positive regression:** an unscouted install returns a structured enabling hint naming `scout_wildlife`. **Negative regression:** an install below threshold after a scout returns `BELOW_ECONOMIC_THRESHOLD` with the observed pressure and no ledger entry.

---

## PA6-05 — Medium (new): beneficial release double-charges and does not scale lot consumption

**Evidence:** `src/farmbench/engine/beneficials.ts#releaseBeneficials` computes `costCents = max(1, round(field.acres * profile.costCentsPerAcre))` and posts it even when it decrements a matching `beneficial:*` inventory lot (`consumeBeneficialLot`, one "each" unit regardless of acres; catalog rows are `unit: "each"` at the per-acre price). (source-verified)

**Fix:** when a lot is consumed, either scale consumption to `ceil(field.acres)` units and skip the cash fee, or keep the cash fee and stop decrementing the lot; align `beneficialInputProductId` and the catalog unit with acres.

**Positive regression:** buy a lot then release on a 100-acre field → total charged once per acre. **Negative regression:** zero lot quantity → `INSUFFICIENT_INVENTORY` with no cash debit.

---

## PA6-06 — Medium (new): `get_value_of_information` computes no value

**Evidence:** `src/farmbench/tools/registry/info-value.ts` (`get_value_of_information`, order 85.5) returns sensor/subscription counts, scouting summaries, trial estimates, forecast calibration and a price catalogue. It contains no cost/benefit, expected-loss or ROI arithmetic, despite the tool name. (source-verified)

**Fix:** add per-row expected benefit using published costs and fidelity/expected-loss bands (or rename to `get_information_portfolio` and publish `valuationBasis: 'none'`).

**Positive regression:** for an installed soil probe, the readout returns an `expectedBenefitCents` and `payback` with an explicit basis. **Negative regression:** for an unmeasured/unsubscribed item it returns `null`, not a fabricated number.

---

## PA6-07 — Low (new): `sensorResidualCents` fallback map misses a kind and under-prices `field_sensor`

**Evidence:** `src/farmbench/engine/info-sensors.ts#sensorResidualCents` maps `field_sensor → rain_gauge`, `soil_probe → soil_moisture_probe`, `weather_station`, `yield_monitor`, but has no `market_terminal` entry (returns 0) and prices every `field_sensor` (including a 42,000¢ `yield_monitor`) at the 18,000¢ rain-gauge cost. Only the fallback in `scoring.ts#sensorCapitalCents` uses it (catalog-matched sensors cost correctly). (source-verified)

**Fix:** map each `SensorKind` (`field_sensor`, `soil_probe`, `weather_station`, `market_terminal`) to its own catalog residual, or return the matched sensor's catalog cost.

**Positive regression:** a legacy market-terminal record carries non-zero residual NAV. **Negative regression:** residual never exceeds the purchase cost.

---

## PA6-08 — Low (new): precision-grid submission writes zones before results; work-order description contradicts auto-binding

**Evidence:** `src/farmbench/tools/registry/field-work.ts` (`soil_test`, line ~1296) calls `precisionGridPrescription` and writes `managementZones` + `prescriptions` into the field immediately, even though `resultsAvailable` is false on submission; reads withhold them, but an earlier test's zones are already overwritten. Also `createFertilizerWorkOrder`/`createIrrigateWorkOrder` call `maybeActivateCropWorkOrder(..., requireRunnable:true)` although the tool descriptions say orders stay proposed until a machine/operator is supplied. (source-verified)

**Fix:** persist pending zones/prescriptions on the test record and publish them only when `soilTestResultAvailable`; correct the tool descriptions to state that bookings auto-bind (or queue) and do not remain `proposed`.

**Positive regression:** submitting a second precision-grid test while one is pending preserves the previous published zones until the new result is available. **Negative regression:** after availability, the new zones become the published set.

---

## Scope notes

- No `src/`, tests, catalogs, configuration or `lat.md/` files were modified during this audit.
- Prior report files in this directory were overwritten; `prior/` and `probes/` (if present) were not touched.
- No runtime behaviour is claimed.
