# Findings and fixes — `sorghum` entity audit

Ranking: **0 Critical / 3 High / 8 Medium / 1 Low**. All findings are **source-verified** from current `src/`; **runtime not re-probed**. No finding claims runtime success.

## High

### F-01 — Drought hedge is an implicit fallback with no telemetry (High)

The crop's defining trait — a flatter water-stress curve than corn — is produced only by the *absence* of a `WATER_STRESS_KY` entry. `waterStressCropIdFor('sorghum')` returns `undefined`, so `etWaterQualityFactor` returns `1 - waterStress(soil)` with no ET/Ky overlay, while corn takes `Math.min(legacy, etDeficitYieldFactor('corn', …))`. Source-derived conclusion: under an ET deficit the sorghum curve **is** flatter (the hedge is real), but it is accidental, has no published sorghum curve, and `etDeficitFactor`/`waterStressKyStage` telemetry is null for sorghum (`agronomy.ts:1280-1282`), so an agent cannot see or plan around the channel.

- Fix: in `src/farmbench/engine/yield.ts#WATER_STRESS_KY` add an explicit shallow `sorghum: { overall: 0.6..0.7 }` group and map it in `waterStressCropIdFor`; extend `waterStressStageFor` to return the `overall` stage for unmapped stages; change `src/farmbench/engine/agronomy.ts:1250-1254,1280-1282` to emit telemetry for every mapped crop so the published curve and the observed factor agree. Keep the curve strictly flatter than corn's (`overall 1.3`, flowering 1.5) so the hedge is preserved by construction rather than by omission.
- Positive regression: for identical ET deficit and soil water, assert `etWaterQualityFactor(sorghum,…) > etWaterQualityFactor(corn,…)` and that `FieldObservation` carries a non-null `etDeficitFactor` for a planted sorghum stand.
- Negative regression: with a deliberately harsh sorghum Ky (e.g. 1.5), the same assertion fails and the drought-hedge claim is flagged; with telemetry removed, the observation assertion fails.

### F-02 — Harvest grade uses a generic 15.5% ceiling and a drifting test-weight band (High)

`src/farmbench/engine/crop-completion.ts:1176-1181` calls `harvestGrade(moisture, testWeight, 15.5, min)` for every crop. Sorghum's own profile has typical harvest 20–26%, ideal 13–14%, drying gate 14% and severe gate 18% (`grain-handling.json:119-125`), so a well-timed sorghum harvest is always stamped `high moisture` (12% haircut). `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying:889-898` then caps the regrade at US No.2 even after the lot is dried into sorghum's 13–13.5% safe band. `grainTestWeightBand` (`crop-quality.ts:864-883`) derives test weight as `base - 2 + quality*6` from base 56, so a high-quality sorghum lot can read 60 lb/bu (a corn-like value) rather than the published 56.

- Fix: pass the resolved `handlingProfile` into `harvestGrade`/`moistureDiscountCents` and use `ideal_harvest_moisture_pct.max`/`elevator_drying_gate_pct`/`safe_storage_moisture_pct` instead of the 15.5 literal; let `grainGradeAfterDrying` reach US No.1 when moisture is inside the safe band; bound `grainTestWeightBand` to the profile's published `[min,max]` band.
- Positive regression: harvest a sorghum stand at 22% moisture, dry to 13.5%, assert the graded lot reaches US No.1 and settles at the full 450¢/bu reference less any documented dock; assert test weight ≤ profile max.
- Negative regression: a 22% lot sold undried earns the raw high-moisture haircut and an 18%+ lot is rejected; a corn lot keeps its existing 15.5 behaviour (no cross-crop drift).

### F-03 — Severe-moisture gate is not uniform across sale outlets (High)

`src/farmbench/tools/registry/markets-tool-sell-spot.ts:298-324` rejects a grain lot above the profile's 18% severe gate with `ELEVATOR_REJECTED` and a drying enabling tool. `settle_elevator` (`registry/logistics.ts:1081-1126`) instead charges drying/shrink and still pays, and direct/specialty handlers (`registry/market-channels.ts:665`, `registry/markets-specialty.ts:1020-1076`) do not apply the gate. A wet sorghum lot that fails the elevator gate can therefore be converted to cash through another outlet, contradicting "every sale outlet enforces the same gates".

- Fix: extract one `assertLotSaleable(lot, grainHandling)` helper wrapping `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition` with the profile's `elevator_severe_moisture_pct`, and call it at the top of `sell_spot`, `settle_elevator`, the specialty handler and the direct-channel handler, returning the same `ELEVATOR_REJECTED` + `manage_storage dry_batch` enabling tool.
- Positive regression: an 18.5%-moisture sorghum lot is rejected identically by all four outlets and no cash/inventory mutation occurs.
- Negative regression: after `dry_batch` brings the lot to 13.5%, every outlet accepts it and pays the graded price; a caller cannot bypass the gate by changing `destinationId`.

## Medium

### F-04 — Identity flags `stubble_crop` / `storage_sensitive` are dead (Medium)
`sorghum.json:72` declares both flags and `src/farmbench/catalog/schemas.ts:221-223` validates them, but no engine or tool code reads them (grep: zero readers). Advertised stubble-residue handling and identity-driven storage sensitivity are therefore absent; storage behaviour comes from the grain-handling profile instead.
- Fix: consume `crop.flags` in `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` residue accounting and in `src/farmbench/engine/drying.ts#grainStorageRiskReadout`, or remove the flags from catalog/schema if they are not intended to drive behaviour.
- Positive regression: two otherwise identical lots, one flagged `stubble_crop`/`storage_sensitive`, differ in residue credit and storage-risk readout through the live call site.
- Negative regression: a crop without the flags is unchanged (neutral residue/spoilage path).

### F-05 — No sorghum flowering-heat rule; heat-dome kill cannot fire (Medium)
`FLOWERING_HEAT_RULES` (`timing-curves.ts:451`) and `floweringHeatGroup` (`crop-zones.ts:1192-1215`) omit sorghum; the heat-dome kill branch in `agronomy.ts:1211-1221` requires `heatGroup !== undefined`. A five-day >35 °C flowering dome can blast corn but not sorghum. The generic `heatStressFactor(tMax, upperTempC=38)` (`agronomy.ts:939-945`) still penalizes days above 38 °C, so the crop is not wholly invincible.
- Fix: add a `sorghum` entry to `FLOWERING_HEAT_RULES` with `thresholdC: 38`, a shallower per-day loss band than corn's 5–10%, and map it in `floweringHeatGroup`; keep the heat-dome kill gate gated on that rule.
- Positive regression: a five-day 39 °C flowering spell reduces sorghum cumulative quality and can trip the heat kill; at 36 °C it does not (38 °C tolerance honoured).
- Negative regression: corn's existing heat behaviour is unchanged; a non-flowering sorghum stand is neutral.

### F-06 — Calibrated Plan-29 planting tiers exclude sorghum (Medium)
`calibratedPlantingCropForCrop` (`timing-curves.ts:305-312`) returns null for sorghum, so only the legacy `PLANTING_SLOPES` (optimum day 145, 0.6%/day late) applies at settlement (`crop-completion.ts:496-503`). The calibrated window advertised in the design map is not live for this crop.
- Fix: add a sorghum `CalibratedPlantingWindow` (optimum May 25–Jun 20, soil gate 12 °C, late tiers from the published calendar) and return `'sorghum'` from `calibratedPlantingCropForCrop`.
- Positive regression: a Jun 21 sorghum planting takes the calibrated tier penalty and a May 25 planting does not.
- Negative regression: corn/soybean calibrated factors are bit-identical to before.

### F-07 — Advertised window end (Jul 5) is past the final-planting deadline (Medium)
`NON_RMA_FINAL_PLANTING_DAYS.sorghum = 170` (Jun 19) while the catalog window ends Jul 5 (Jan day 186). Source-derived: a Jul 5 planting is `void_uninsured` and takes `FINAL_PLANTING_VOID_FACTOR = 0.7` (`timing-curves.ts:726,761-795`, `crop-completion.ts:507-514`). The order tool warns `past_final_planting` (`registry-work-order-planting.ts:149-161`) but the catalog and guide do not disclose the mismatch.
- Fix: align `sorghum.json` window end with day 170 or publish the insurance deadline in `get_crop_guide`; keep the 0.7 fitness penalty for post-deadline plantings.
- Positive regression: planting on the last advertised day shows the deadline in the guide and applies the 0.7 factor with a warning.
- Negative regression: a May 25 planting remains fully covered with factor 1.

### F-08 — Crop-specific observability gaps (Medium)
`get_crop_guide` returns a generic zone bulletin (observability.ts:824-876) with a six-stage ladder that omits `boot`, a flat 12 GDD/day flowering forecast (`phenology.ts:10,28-32`), and a generic `ZONE_SAFE_MOISTURE_PCT` moisture note (`:867`) instead of sorghum's 13–13.5%. `get_field_status` publishes raw soil/water data but no computed water/nitrogen stress factor or next enabling tool (`:250-338`).
- Fix: drive `get_crop_guide` from `findCropDefinition`/`grainHandling` for window, stages (include `boot`), stress basis and safe bands; add `waterStress`/`nitrogenStress`/`daysBehind`/`nextEnablingTool` to the `get_field_status` row using `agronomy.ts` telemetry.
- Positive regression: guiding `sorghum` returns its May 15–Jul 5 window, 1,300/38/10 basis, 13–13.5% safe band, and a status row with a numeric stress factor and enabling tool.
- Negative regression: other crops keep their existing guide/status shape (no spurious fields).

### F-09 — Sorghum N recommendation is corn-shaped, not the published 100 lb/ac (Medium)
`sorghum.json:103` `nitrogen_reference_lb_ac: 100` is consumed only by `catalog/economics.ts:127-135`. Live demand is 145 kg N/ha (~129 lb/ac) with corn-shaped uptake (`nutrient-demand.ts:75,170-176`), and the only MRTN recommendation path is corn-only and applied only for corn-on-corn (`nutrient-recommendations.ts:70,384`, `registry-work-orders.ts:628-642`). An agent following the 100 lb/ac advice under-feeds the crop's modelled demand.
- Fix: add sorghum-specific `cropUptakeShapes`/`CropUptakeBaseline` and a sorghum nitrogen recommendation keyed to the catalog's 100 lb/ac reference; route the fertilizer work-order warning through it for `fertilizer-n`.
- Positive regression: a sorghum N order at 100 lb/ac matches the engine recommendation and a 160 lb/ac order warns over-application against the flatter yield response.
- Negative regression: corn MRTN warnings are unchanged.

### F-10 — No sorghum variety or specialty/co-op programme (Medium)
`engine/varieties.ts:29-98` and `catalog/data/varieties/varieties.json` have no sorghum entries, so `varietiesForCrop('sorghum')` returns `[]` (`varieties.ts:100`) and the planting tool's registered-variety list is empty. `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:584-690`) has no sorghum programme, so no identity-preserved/co-op premium channel exists for the crop.
- Fix: add a sorghum variety (with GDD/cold/drought traits) and a sorghum specialty programme with documents/premium, wired through the existing `sample_lot`/settlement path.
- Positive regression: a named sorghum variety can be selected at planting and an in-spec sorghum lot earns the published programme premium at settlement.
- Negative regression: crops without a programme remain unpriceable by it.

### F-12 — Rotation pathogen pressure counts only the same crop (Medium)
`rotationPathogenPressure` (`crop-quality.ts:567-589`) filters `record.cropId === cropId` and `ROTATION_INTERVAL_YEARS.sorghum = 1` (`:525-538`); a preceding small grain or sorghum does not raise pressure for the following sorghum. The favourable bonus is limited to preceding soybean/alfalfa/cover_mix (`:354-356`).
- Fix: add a host-group map (sorghum + small grains share a pathogen group) consumed by `rotationPathogenPressure`, with a published interval for sorghum.
- Positive regression: a sorghum-after-wheat field shows elevated pathogen pressure and a lower `refinedRotationQualityFactor` than a soybean-preceded field.
- Negative regression: a first-year field keeps factor 1 (no history) and a non-host predecessor is neutral.

## Low

### F-11 — Advisory-only helpers with published sorghum data but no live caller (Low)
`specialtyCropEconomicsBand` has a sorghum spread row (`crop-quality.ts:671,675`) but zero callers; `harvestIntakeCeiling` (`elevator.ts:896`) likewise has zero callers despite documentation describing it as a scheduler gate. Neither reaches settlement, so the advertised drying-intake ceiling and economics band are not consequential.
- Fix: either wire `harvestIntakeCeiling` into the harvest work-order activation gate and `specialtyCropEconomicsBand` into `get_field_budget`, or relabel both as advisory in `lat.md/crop-operations.md` and the tool descriptions.
- Positive regression: a small dryer setup pauses combines before intake overflow; the budget tool shows a sorghum p10/p50/p90 margin band.
- Negative regression: large capacity and no bound case leave current behaviour unchanged (no spurious pauses).
