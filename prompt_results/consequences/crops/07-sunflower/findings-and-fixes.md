# Findings and fixes — sunflower

Severity follows the shared consequence contract: Critical (state corruption/money mint/core-loop), High (major missing consequence or exploitable bypass), Medium (partial mechanic/hidden state), Low (document drift).

## F-SF-01 — High — In-season Sclerotinia/head rot not settled for sunflower

**Finding.** `engine/crop-completion-harvest.ts:984` gates `sclerotiniaDiseasePressure` behind `else if (crop.id === 'dry_bean')`. The profile itself is named `dry_bean_sclerotinia` and the host map marks sunflower as a Sclerotinia host (`engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`), but a harvested sunflower stand gets no in-season `diseasePressure`, no `sprayedProtectant` credit and no `US No. 2` disease grade. Only rotation pressure via `refinedRotationQualityFactor` reaches value.

**Fix.** Extend the branch to `crop.id === 'sunflower'` using `PEST_PROFILES['dry_bean_sclerotinia']`, persist `diseasePressure`/`sprayedProtectant` in `harvestReport` as the dry-bean branch already does, and add a head-rot alert in `engine/observe-alerts.ts` keyed to the same pressure.

**Positive regression.** Wet sunflower after dry bean, no fungicide → `diseasePressure > 0`, grade drops, NAV below clean-control; label-compliant fungicide removes the profile's `treatmentEfficacy` share.

**Negative regression.** Clean-rotation sunflower with no leaf wetness → `diseasePressure = 0`, no grade loss; a caller-supplied spray label without a completed order must not credit protection.

## F-SF-02 — High — Bird damage has no live crop-loss consequence

**Finding.** No symbol writes a bird-loss share to a sunflower stand or `harvestReport`. `engine/wildlife.ts#bird_netting` and `scout_wildlife` record controls/observations only; a stand left past the Nov 10 harvest end carries no quantity or grade penalty for bird exposure.

**Fix.** Add a bounded exposure-driven `birdDamagePct` to the sunflower stand in `engine/phenology.ts`/`engine/agronomy.ts`, fold it into `applyHarvestCompletion` as a quantity and grade-ceiling factor, and publish a bird-risk alert with `install_wildlife_control` as `enablingTool`.

**Positive regression.** Netted/exposed comparison under the same seed shows netted lot grade and quantity above the unnetted control for a real net cost.

**Negative regression.** No net and exposure beyond the window → persisted loss in lot and NAV; a caller label cannot restore full value.

## F-SF-03 — Medium — Advisory aliases must not be cited as live

**Finding.** `engine/timing-curves.ts#lodgingLossFactor` and `engine/yield.ts#waterStressFactor` are published legacy calculators with no production caller. Current live channels are `engine/yield.ts#lodgingStressFactor` and `WATER_STRESS_KY`/`etDeficitYieldFactor`. Treating the aliases as settlement mechanics overstates coverage.

**Fix.** Keep the aliases but retain the `@lat` notes and cross-reference tests that mark them advisory; do not route harvest settlement through them.

**Positive regression.** A lodged stand loses yield through `lodgingStressFactor` in the agronomy-to-harvest pass.

**Negative regression.** Calling `waterStressFactor` alone leaves state unchanged; verify no test or tool claims it as a live multiplier.

## F-SF-04 — Medium — Contract-gate constant is in the wrong module per prompt anchor

**Finding.** The prompt anchors `CONTRACT_GATED_CROPS` under `engine/specialty-contracts.ts`, but the symbol is defined at `engine/timing-curves.ts:1037` as an alias of `CONTRACT_DISCOUNTED_CROPS`. `identityPreservedSettlementCents` and `contaminationDowngrade` are correctly in `specialty-contracts.ts`. This is link drift, not a behavior defect.

**Fix.** Update the audit reference to `engine/timing-curves.ts#CONTRACT_GATED_CROPS` and keep the backward-compatible alias documented.

**Positive regression.** Unsigned sunflower lot harvest report carries `contractSettlementMode='spot_fallback'` and factor 0.8.

**Negative regression.** A caller-marked "contract" flag without state-backed `hasOpenContractForCrop` still falls back to 0.8.

## F-SF-05 — Low — Head-rot weather seam is `realism_v1`-only in the prompt

**Finding.** `plantingFrostStandFails` is a seeded helper on the `planting.frost` stream; under `standard` it is reachable only through the work-order path, and the `realism_v1` grid/zone frost seams were not probed. No runtime claim is made.

**Fix.** Keep the standards identity documented and probe the `realism_v1` frost/leaf-wetness seam under explicit authorization before claiming zone-level head rot.

**Positive regression.** Authorized probe shows zone-level frost injury persisted in realism state.

**Negative regression.** Standard run without probe is reported as not re-probed, never as runtime-success.

## Verified as current (not findings)

- `fs25_boosted` pollination is live at 0.5 (`engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY`), consumed by `pollinationFactor` and by harvest quality (`engine/bees.ts#pollinationSensitivity`).
- Oilseed self-heating fires at 15% moisture / 15 °C / 12 h with 0.2% nightly shrink and `SILO_HEATING` notice (`engine/storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS`, `engine/market-system.ts:538-583`).
- `storage_sensitive` flag drives `grainGradeAfterStorageDays` through `isStorageSensitiveCrop` (`engine/crop-quality.ts:1277,1303`).
- Sunflower is contract-gated only in the priced-fallback sense: `spot_fallback` at 0.8, not a hard sale refusal (`engine/timing-curves.ts#contractSaleMode`).
- All settled value is in pounds: `sunflower.json#base_price.unit = 'lb'` and `crop-completion-harvest.ts:1184` multiplies that price by the lot's pound quantity.
- Frost stand failure, shatter, grain-night shrink, IP spec gates, replay dedup and `assertStateInvariants` all have current source callers.
