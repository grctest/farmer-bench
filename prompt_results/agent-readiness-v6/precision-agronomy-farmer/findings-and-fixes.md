# Findings and fixes

Ranked by severity. Every finding is source-verified unless its evidence column says otherwise. No source, test, catalog, config or `lat.md/` file was modified by this audit.

Severity scale: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

---

## PAF-01 (High) — VRI caller multipliers over-apply water without metered cost

**Where:** `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`, `#settleVariableIrrigation`; consumed by the irrigation completion in `src/farmbench/engine/water-rights.ts`; exposed by `src/farmbench/tools/registry/crop-animal-expansion.ts#set_variable_irrigation`.

**Observed:** `set_variable_irrigation` accepts any per-zone factor in 0.5..1.5 for known zones with no link to a persisted prescription or other evidence. At settlement, each zone receives `effectiveMm = appliedMm × factor`, and the field's soil water rises by the acreage-weighted mean of those effective depths. Pumped volume, energy and cost are computed from `appliedMm` alone (`irrigationVolumeLitres`, `irrigationEnergyKwh`, `irrigationEnergyCostCents`). Setting every zone to 1.5 therefore delivers 50% more soil water for the same metered pass and the same water-right `usedMl`. This matches the prior PA-03 lead; independently re-derived here.

**Why High:** it is economically exploitable every irrigation pass, it defeats the purpose of variable rate, and no invariant catches it.

**Exact fix:** in `settleVariableIrrigation`, compute `meanFactor = Σ(factor × zoneAcres) / Σ(zoneAcres)` and cap each zone's factor by `1 / max(1, meanFactor)` before computing `effectiveMm` (redistribution only, never net gain); additionally bill `volumeMl` on the weighted effective depth rather than `appliedMm`, or reject a batch whose weighted mean exceeds 1 in `setVariableIrrigation` with a registered `VRI_MEAN_EXCEEDS_ONE` code. Optionally require factors to come from a persisted prescription id.

**Positive regression scenario:** a field with two equal-acre zones set to 0.5 and 1.5 settles to a weighted mean of 1.0, so total field soil-water gain and `usedMl` equal the neutral pass while the 0.5 zone receives less and the 1.5 zone more.

**Negative regression scenario:** all zones set to 1.5 cannot increase field soil water or `usedMl` beyond the neutral pass (either refused or normalized); a single-zone 1.5 request is normalized to 1.0.

---

## PAF-02 (High) — Strip-trial variety decision is unreachable in a 365-day horizon

**Where:** `src/farmbench/engine/strip-trials.ts#stripTrialVarietyDecision`, confidence logic in `#stripTrialEstimate`, `STRIP_TRIAL_MIN_YEARS`/`STRIP_TRIAL_MAX_YEARS`, `#stripTrialYearReady`.

**Observed:** `stripTrialVarietyDecision` returns null unless `estimate.confidence === 'high'`. `stripTrialEstimate` assigns `high` only when `results.length >= 3` and SE < 0.5 × |mean|. A result for a given season requires `stripTrialYearReady`: the start year reports at `max(startDay, 300)`, and later years only once the next year is reached (day 365). Any 365-day scored run yields at most one result (see the arithmetic in `06-experiments.md`), so confidence is `low` at best and the decision can never fire. This matches the prior F08-01 lead; the start-year inclusion is real, but the decision gate is still impossible in-horizon.

**Why High:** the advertised decision/settlement half of the trial capability is dead inside the benchmark horizon.

**Exact fix:** give `stripTrialVarietyDecision` a horizon-aware basis, e.g. accept `confidence === 'moderate'` (2 seasons) or a one-season pooled 80% interval that excludes zero when `estimate.durationYears <= estimate.completedYears`, and extend the `basis` union beyond `'strip_trial_high_confidence'`; alternatively refuse a multi-year trial whose remaining horizon is shorter than its duration at booking, with an explicit warning, and make the one-season estimate the documented decision basis.

**Positive regression scenario:** a 1-year trial whose 80% interval is [2.0, 8.0] bu/ac returns a decision for the winning variety with an explicit one-season basis.

**Negative regression scenario:** a 1-year trial with interval [-3.0, 4.0] returns null; a 3-year trial started on day 1 still cannot return a decision before the horizon ends.

---

## PAF-03 (Medium) — Pending precision-grid prescriptions are readable before lab results

**Where:** `src/farmbench/tools/registry/field-work.ts#soil_test` (writes `managementZones`/`prescriptions` immediately), `src/farmbench/tools/registry/observe.ts#get_fields` (spreads the field minus `cropStand`, `soil`, `soilTests`), versus the withholding in `src/farmbench/tools/registry/observability.ts#get_field_status` and `#get_zone_detail`.

**Observed:** a precision-grid submission persists the derived zone plan at submission time, before `availableAt`. `get_field_status`/`get_zone_detail` hide it through a `prescriptionsPending` predicate, but `get_fields` returns `prescriptions` and `managementZones` verbatim. The agent therefore sees the unpublished rates through a different read, which undermines the pending-result discipline and the guards in `variable_rate_apply`/`createFertilizerWorkOrder`.

**Exact fix:** in `get_fields`, strip `prescriptions` and pending `managementZones` when any precision-grid soil test is unavailable (reuse the same predicate as `get_field_status`), or move the zone-plan write out of the `soil_test` handler into Night settlement when `soilTestResultAvailable` first becomes true.

**Positive regression scenario:** after submitting a pending grid test, `get_fields` shows no prescriptions; after `availableAt`, they appear.

**Negative regression scenario:** an existing prescription from a prior available test is not hidden by a later pending test on the same field.

---

## PAF-04 (Medium) — The settled public strip-trial seam has no reader

**Where:** `src/farmbench/engine/strip-trials.ts#settleStripTrialsNight` (writes `state.stripTrials[].status/seasonsObserved/resultYieldPerAcre/resultError/varietyId`), `src/farmbench/tools/registry/info-economy.ts#get_trial_results`, `src/farmbench/tools/registry/info-value.ts#get_strip_trials`.

**Observed:** `get_trial_results`/`get_strip_trials` read `info.stripTrials` and recompute `stripTrialEstimate`; the mirrored `state.stripTrials` rows are referenced only by the invariant validator. Even in a long run where a decision fires, the agent cannot read it.

**Exact fix:** merge `state.stripTrials` rows into `get_strip_trials` output by trial id (status, seasonsObserved, resultYieldPerAcre, resultError, varietyId), or publish them in the observation's info snapshot.

**Positive regression scenario:** after the settlement Night, `get_strip_trials` shows `status: complete` and the recommended `varietyId` when one exists.

**Negative regression scenario:** a running trial shows `status: running` and no `varietyId`, and its estimate is unchanged.

---

## PAF-05 (Medium) — Wildlife recommendations derive from hidden pressure after sightings go stale

**Where:** `src/farmbench/engine/wildlife.ts#installWildlifeControl` (decision observations fallback), `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status` (`decisionValues` fallback to `wildlifePressure`).

**Observed:** `observedWildlifePressureStatus` correctly reports null pressure when the sighting is older than 30 days, but both the status recommendations and the default-enforced install payback then use `wildlifePressure(seed, clock, field)` — the hidden seeded draw. The published context says a stale sighting reports null rather than stale numbers, so the recommendation block contradicts the disclosure and gives an oracle on hidden pressure.

**Exact fix:** remove the hidden-pressure fallback from decision inputs; when no fresh observation exists, return `economicPayback: null` with `reason: 'stale_observation'` and `enablingTool: 'scout_wildlife'`, and make the enforced install refuse with `SIGHTING_STALE` (or fall back to the last *observed* values with their uncertainty).

**Positive regression scenario:** 31 days after a sighting, `get_wildlife_status` returns no numeric recommendations and `install_wildlife_control` without `advisoryOnly` refuses naming `scout_wildlife`.

**Negative regression scenario:** with a fresh sighting, recommendations and payback equal those computed from the observed (noisy) values.

---

## PAF-06 (Medium) — `scout_field` persists exact un-noised pressure

**Where:** `src/farmbench/tools/registry/field-work.ts#scout_field` (`scoutingEntry.pressure`, `uncertainty: 0.08`), read back by `get_scouting_history`.

**Observed:** the tool returns noisy `weeds/insects/disease` values, but the persisted history entry stores `pressure` from the un-noised `scopedComponents` and a fixed uncertainty, so any agent can read exact pressure from history for free.

**Exact fix:** persist pressure from the noisy observed values (e.g. max of the returned components) and derive `uncertainty` from `noiseMultiplier`; keep exact components internal to the advisory computation.

**Positive regression scenario:** with the maximum noise (multiplier 0.15) the persisted pressure differs from the component truth and lies inside the published noise band.

**Negative regression scenario:** with no sensors the persisted pressure equals the observed value and the fixed 0.08 uncertainty path is unchanged.

---

## PAF-07 (Medium) — Information fidelity spending has no committed profitability evidence

**Where:** `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`, `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier`, `src/farmbench/tools/registry/info-value.ts#get_value_of_information`; the 120-lens registry `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` (the v6 persona set has a `v6-paid-weather-service-farmer` lane, not in the committed artifact).

**Observed:** noise multipliers reach scouting/advice/trial/imagery reads and bounded channels (price advice ±1% on a sale, imagery-derived VRI factors), but nothing calibrates or counterfactually proves the benefit. No information/sensor lens exists in either registry, `get_value_of_information` is descriptive, and the committed reference attempts are all unprofitable. This is the unresolved half of the prior F08-02: "noise is advisory, not priced" remains substantially true for outcomes.

**Exact fix:** add a committed counterfactual lens (e.g. `info-fidelity-sensor`) to `COUNTERFACTUAL_LENSES` with a priced seam (advice error band or imagery VRI factor) and a documented metric, and extend `get_value_of_information` to publish an explicit expected-value estimate with its assumptions and the settlement channels that actually consume noise.

**Positive regression scenario:** on the fixed lens seed, the careful arm (sensor + delivered price advice) has a strictly positive NAV delta over control.

**Negative regression scenario:** with no sensor coverage the lens delta is exactly zero, so no benefit is invented.

---

## PAF-08 (Medium) — Scouting sensor-kind resolution drifts between walk and visit

**Where:** `src/farmbench/tools/registry/field-work.ts#scout_field` (calls `scoutingSensorMultiplier(..., 'pest', ...)` regardless of the requested focus) versus `src/farmbench/tools/registry/info-economy.ts#scout_field_visit` (hard-coded `focus === 'moisture' ? ['weather_station','soil_probe'] : …`) versus the shared `src/farmbench/engine/info-sensors.ts#sensorKindsForFocus` (`moisture` includes `field_sensor`).

**Observed:** the two scouting paths resolve different hardware for the same focus, and the free walk ignores the focus entirely: a moisture walk is priced as a pest read, while a moisture visit omits the rain gauge that the shared table says covers moisture.

**Exact fix:** call `scoutingSensorMultiplier(info.sensors, focus, field.id, current)` in both handlers.

**Positive regression scenario:** for a moisture focus with a rain gauge installed, both the walk and the visit report the same reduced noise multiplier.

**Negative regression scenario:** a soil probe leaves a pest read's noise multiplier unchanged on both paths.

---

## PAF-09 (Medium) — `run_strip_trial` prices whole-field acres regardless of `stripAcres`

**Where:** `src/farmbench/engine/strip-trials.ts#createStripTrialRecord` (`stripTrialCostCents(input.field.acres, …)`), `src/farmbench/tools/registry/info-economy.ts#run_strip_trial`.

**Observed:** `stripAcres` is parsed, validated and stored only on the public `StripTrialState`; cost and owner hours use the full field acres, so a half-field trial pays full price.

**Exact fix:** thread a validated `trialAcres = min(stripAcres, field.acres)` into `createStripTrialRecord` (new input field) and use it for cost/owner hours; refuse `stripAcres > field.acres`.

**Positive regression scenario:** a 20-acre trial on a 40-acre field costs `5,000 + ceil(20 × reps × 40)`.

**Negative regression scenario:** `stripAcres: 60` on a 40-acre field is refused with `VALIDATION_ERROR`.

---

## PAF-15 (Medium) — Catalog-only varieties get a hash-based trial response

**Where:** `src/farmbench/engine/strip-trials.ts#trialYearResult` (looks up `varietiesForCrop(trial.cropId)` only), `src/farmbench/catalog/varieties.ts#selectStripTrialVarieties` (registered ids include catalog SKUs).

**Observed:** the booking accepts the union of catalog and engine variety ids, but the yearly response resolves traits only from the engine list. A catalog-only SKU falls into the `stableHash(...) % 21 - 10` ±10% pseudo-response, so the trial reports a synthetic difference unrelated to the variety the agent bought.

**Exact fix:** resolve both variety ids through the same catalog-aware resolver used at booking (persist the trait inputs on the trial record) and return `VARIETY_UNRESOLVED` instead of synthesizing a hash response when traits are unavailable.

**Positive regression scenario:** a trial on two catalog-only SKUs uses their `yieldPotentialFactor` difference.

**Negative regression scenario:** an unknown variety id is refused rather than priced from a hash.

---

## PAF-10 (Low) — `buy_sensor` reports a field id for farm-wide devices

**Where:** `src/farmbench/tools/registry/info-economy.ts#buy_sensor` result data.

**Observed:** `fieldId` in the response echoes the caller's field even when `coverageAcres === null`, while the installed record stores `fieldId: null`.

**Exact fix:** report `fieldId: fieldScope`.

**Positive regression scenario:** buying a market terminal with `field_id: 'F-001'` reports `fieldId: null` and a field-less installed record.

**Negative regression scenario:** a field sensor reports its field id.

---

## PAF-11 (Low) — `soil_test` writes cash by subtraction instead of the ledger balance

**Where:** `src/farmbench/tools/registry/field-work.ts#soil_test`.

**Observed:** `finance.cashCents: state.finance.cashCents - test.costCents` instead of deriving from the just-posted ledger.

**Exact fix:** use `accountBalanceCents(ledger, 'cash')` as the other handlers do.

**Positive regression scenario:** cash after the call equals the ledger cash balance.

**Negative regression scenario:** any other cash posting in the same handler cannot cause a drift.

---

## PAF-12 (Low) — `scout_wildlife` ignores information fidelity

**Where:** `src/farmbench/tools/registry/wildlife.ts#scout_wildlife`.

**Observed:** `noiseMultiplier = 1` is hard-coded; a caller value is echoed as ignored. Sensors and subscriptions never improve a wildlife sighting even though they improve pest scouting.

**Exact fix:** thread `scoutingSensorMultiplier`/`scoutingSubscriptionMultiplier` (or explicitly document that wildlife scouting has no fidelity upgrade).

**Positive regression scenario:** an installed field sensor reduces the sighting's error band.

**Negative regression scenario:** without sensors the draw is byte-identical.

---

## PAF-13 (Low) — `get_strip_trials` is a renamed duplicate of `get_trial_results`

**Where:** `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`.

**Observed:** the entry is `...getTrialResults` with a new name and description; it adds no read surface and cannot show the settled seam.

**Exact fix:** either remove the alias or make it the settled-seam reader (see PAF-04).

**Positive regression scenario:** `get_strip_trials` returns the settled status and variety decision.

**Negative regression scenario:** the registry still has exactly one entry per name.

---

## PAF-14 (Low) — `get_advice` advertises staged delivery that only some reads provide

**Where:** `src/farmbench/tools/registry/info-advice.ts#get_advice`.

**Observed:** the description says a paid read "stages a signal delivered after the published lag", but `staged` is non-null only for market topics or `source.id === 'paid_weather_service'`. A paid weather read from another source charges cash and hours and returns only the provisional read.

**Exact fix:** stage a pending request for every paid weather-source read (or every paid read), or narrow the description to name exactly which reads stage a signal.

**Positive regression scenario:** a paid frost read from the extension source returns `dueAt`/`signalRef`.

**Negative regression scenario:** the free advisory read stages nothing and charges nothing.
