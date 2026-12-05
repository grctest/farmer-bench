# 110 — Findings and fixes (ranked)

## F110-01 — High — Fidelity-to-payoff binding incomplete (prompt still-open, NARROWED — partially resolved since audit)
- Resolved part (do not re-report): price-topic advice now settles — `adviceSalePriceMultiplier` in `sell_spot` (`markets-tool-sell-spot.ts:628-635`), `adviceHtaDecision` in `marketing-contracts.ts:742`, fresh/stale fail-closed (`market-advice.ts:458-481`).
- Still open: (1) strip-trial decision written but never consumed by planting/input handlers (grep: `recommendedVarietyId` only in `engine/strip-trials.ts`); (2) forecasts scored read-only, no signal→forecast/sale binding; (3) yield/weather fidelity gaps (`info-advice.ts:510-515` sensor=1 for yield); (4) advice signal not crop-bound nor single-use.
- Exact fix: (1) in the `plant_field` work-order creator, when `state.stripTrials` record for field+crop is `complete` with `varietyId`, default/restrict `varietyId` to it (echo override in `ignoredArgs`/data when caller differs). (2) `submit_forecast` accept `signalRef` and seed value from delivered signal topic. (3) `adviceSaleDecision` require `signal.subjectId`/crop match sale crop; delete/mark-used delivered signal in sell handler after successful posting. (4) yield topic: include `field_sensor/yield_monitor` kinds in sensor multiplier branch.
- Regression (+): completed 3-yr trial → `plant_field` without varietyId uses winning variety; corn signalRef on soybean sale → `WRONG_TOPIC`; reused signalRef second sale → `UNKNOWN_ID`. Regression (−): no signalRef sale byte-identical pricing; trial incomplete → caller variety honored.

## F110-04 — High — Strip decisions mathematically impossible for 1–2 year trials
- Evidence: confidence high requires ≥3 years (`strip-trials.ts:226-231`); decision requires high (`:251-257`). Durations 1–2 sold at full price can never recommend.
- Exact fix: allow `moderate` (2-yr) decisions when 80% CI excludes 0 in `stripTrialVarietyDecision`, or reject durationYears<3 at purchase with published reason. Prefer former + disclose.
- Regression (+): synthetic 2-yr estimate, CI [0.5, 2.0] → decision=B. Regression (−): CI spans 0 → null both durations.

## F110-02 — Medium — `buy_sensor quantity>1` charges for deduped copies
- Evidence: duplicate check once (`info-economy.ts:318-331`), then `quantity` identical records created/charged (`:339-363`); `sensorNoiseMultiplier` dedups by `sensorId:fieldId` (`info-sensors.ts:196-199`) so copies 2..10 add cost, zero fidelity. Farm-wide sensors: same.
- Exact fix: in `buy_sensor` invoke, loop duplicate check per unit (or reject `quantity>1` when scope already active / for farm-wide kinds); charge only for units that change the multiplier key set.
- Regression (+): `buy_sensor rain_gauge qty=3 field=f1` with none active → either 1 charged or `DUPLICATE_SENSOR` on units 2–3, ledger = 1×cost. Regression (−): qty=1 unchanged.

## F110-03 — Low — Sensor cap counts expired; subscriptions prune (inconsistent lifecycle)
- Evidence: cap uses `(info.sensors??[]).length` incl. expired (`info-economy.ts:332`); subscribe prunes via `pruneExpiredSubscriptions` (`:469-472`, engine `info-subscriptions.ts:138-143`); sensors never pruned anywhere (grep).
- Exact fix: prune in `buy_sensor` with `activeSensors` retained list before cap check, mirroring subscribe.
- Regression (+): 40 expired sensors → new purchase allowed, expired retained=false in result. Regression (−): 40 active → `LIMIT_REACHED`.

## F110-05 — Low — Forecast loop free and stake-free (by design, but persona-relevant)
- Evidence: `submit_forecast` has no cash/hours gate (`info-economy.ts:1073ff`); description: "never change farm physics" (`:1072`). Calibration is recomputed read-side only.
- Exact fix (if skill is meant to matter): optional `signalRef`-seeded submission + publish `valueOfInformation` delta when a verified forecast was submitted before a sale; otherwise relabel stage as measurement-only in lat/tool description (already largely disclosed — keep).
- Regression (+): forecast submitted from delivered signal → calibration row carries `signalRef`. Regression (−): bare submission unchanged.
