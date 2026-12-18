# Findings and fixes — oats

All findings are **source-verified** against current `src/` files. Severity per the
prompt: Critical (core-loop blocker / state corruption / harness crash / money mint),
High (advertised capability dead, materially misleading, economically exploitable or
major compliance gap), Medium (partial mechanic, hidden state or material agent
friction), Low (localized schema/document/helper drift). Runtime behaviour was **not
re-probed**; no finding claims a runtime success.

| ID | Severity | Finding (source-verified) | Exact file/symbol fix | Positive / negative regression |
|---|---|---|---|---|
| OA-01 | **High** | The `food_grade_oats` specialty programme declares `moisture_record` and `test_weight_record` in `documents`, but `specialtyIdentityGates` has no gate for either document (only `variety_record`, approved SKU, `isolation_record`, `cleanout_log`, `off_type_sample`, `refuge_record`, stewardship audit). The +75¢/bu food-grade premium can therefore settle without the declared moisture/test-weight evidence. The lot's own moisture/test weight still price most outlets via `settledLotPriceCents`, but the specialty contract's documented compliance gates are inert, and `lotQualityPricingInputs` never passes `severeMoisturePct`. | `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`: add `moistureRecord` and `testWeightRecord` booleans, e.g. `const moisture = !has('moisture_record') || (typeof record.moisturePct === 'number' && record.moisturePct <= 13); const testWeight = !has('test_weight_record') || (typeof record.testWeightLbPerBu === 'number' && record.testWeightLbPerBu >= 32);`; extend `SpecialtyIdentityRecord` with those two fields; include both in `allMet` and in `specialtyIdentityFailures`; derive them in `src/farmbench/tools/registry/markets-specialty.ts#deriveIdentityRecord` from the persisted lot (`moisturePct`, `testWeight`/grain-handling band), never from caller args. | **Positive:** an in-spec, documented oats lot earns the 75¢/bu food-grade premium; a 12.5% / 32 lb lot passes. **Negative:** an 18% or sub-32 lb lot (or one missing either record) fails the gate and is downgraded to feed / spot at the 0.8× fallback with a named rejection code. |
| OA-02 | **Medium** | The market catalog exposes `spot_elevator` and `food_hub` to oats, but `coop_contract.crop_ids` and `direct_csa.crop_ids` omit `oats`. Two of the four channels named in the prompt (co-op contract and direct/CSA) cannot accept oats, so their +2% / +22% premiums are unreachable. `food_hub` (+8%) and the `food_grade_oats` specialty premium do exist. | `src/farmbench/catalog/data/markets/markets.json`: add `"oats"` to the `crop_ids` arrays of the `coop_contract` and `direct_csa` channels (mirror the `food_hub` entry). Catalog hash/provenance will change; update any pinned catalog hash evidence. | **Positive:** `sell_spot` / direct-channel settlement of an oats lot through `coop_contract` and `direct_csa` succeeds at the channel premium. **Negative:** an unsupported channel still returns a specific `UNKNOWN_CHANNEL`/crop-not-served rejection rather than minting cash. |
| OA-03 | **Medium** | The Jul 5–25 oats harvest window is advisory only: `outsideCatalogWindowWarning` is explicitly "Non-blocking", and `createHarvestWorkOrder` merely appends the warning to an otherwise successful booking. Early/late harvest is priced (moisture dock, shatter, mould) but never refused, so the published window is a display fact rather than an enforced gate. | `src/farmbench/tools/registry-work-order-harvest.ts` (harvest booking, ~line 625): either enforce a hard refusal outside the catalog window with an `OUTSIDE_HARVEST_WINDOW` rejection code and an enabling tool, or — if advisory-by-design is intended — publish that policy explicitly in `src/farmbench/tools/registry/observability.ts#getCropGuide` `catalogDetail` (`harvestWindowAdvisory: true`) so the agent is not misled. | **Positive:** a Jul 10 harvest books normally; a Jul 28 harvest is visibly flagged/blocked per chosen policy. **Negative:** a Jul 28 booking cannot silently claim an in-window lot grade/moisture. |
| OA-04 | **Low** | `cropUptakeBaseline.oats.targetYield = 100 bu/ac` while the catalog ceiling is 90 bu/ac, and its `nitrogenKgHa = 99` (~88 lb/ac) exceeds the catalog's 60 lb/ac N reference. `smallGrainNitrogenRecommendation` correctly publishes 60 lb/ac, but the biological uptake profile is built for a larger crop than the ceiling permits. Realized uptake is scaled by realized yield, so this is calibration drift, not a production blocker. | `src/farmbench/engine/nutrient-demand.ts#cropUptakeBaseline.oats`: set `targetYield: 90` and reconcile `nitrogenKgHa` toward the 60 lb/ac (≈67 kg/ha) reference, or add an explicit `basis: 'biological-demand'` note distinguishing the higher demand curve from the agent-facing recommendation. | **Positive:** a 90 bu/ac ceiling lot reconciles its N uptake with the 60 lb/ac guidance. **Negative:** a 60 bu/ac lot is not over-debited by a 100 bu/ac baseline. |
| OA-05 | **Low** | The prompt-named `estimateFieldHarvestMoisturePct` has no production caller; live harvest settlement and `get_field_status` use `estimateCalibratedHarvestMoisturePct` (same module) via `estimateHarvestMoisture` / `predictedHarvestMoistureFor`. The capability is live, but the named helper is not the authority. | Route production callers through `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` (or have it delegate to the calibrated helper), **or** update the implementation map / tool catalog to name `estimateCalibratedHarvestMoisturePct` as the live authority. | **Positive:** the named helper's output matches settled lot moisture. **Negative:** changing only the named helper cannot silently desync settlement. |
| OA-06 | **Low** | Straw byproduct: `L-<order.id>-STRAW` is minted, but the dedicated anti-double-count helpers `strawIncomeOnceKey`/`strawIncomeAlreadyPosted` and `STRAW_INCOME_POST_KEY` have no callers. Straw is sold only through the generic `sell_product` livestock-product path; inventory consumption prevents a literal double sale, but the intended once-only income stamp is dead. | Wire `src/farmbench/engine/market-sale-paths.ts#strawIncomeAlreadyPosted` / `strawIncomeOnceKey` into the `straw-bedding` sale branch of `src/farmbench/tools/registry/markets.ts#sellProduct`, stamping `incomePostedStamp` on the sold lot before posting `other_income`; or delete the dead helpers and document that inventory consumption is the sole guard. | **Positive:** a straw lot sold once posts `other_income` once. **Negative:** a replay/retry cannot post straw income twice or re-sell a zero-quantity lot. |
| OA-07 | **Low** | Most oats catalog provenance rows are `estimate`/`low` (calendar, gdd, seeding, economics, nitrogen), but `getCropGuide#catalogDetail` does not expose per-field confidence; only `get_observation` carries an evidence summary. An agent cannot tell that the 90 bu ceiling / 400¢ price / 1,100 GDD are provisional. | `src/farmbench/tools/registry/observability.ts#getCropGuide`: add `provenance: catalogCrop.provenance` to `catalogDetail` (and/or an `evidenceStatus: 'provisional'` label on `cropGuide`). | **Positive:** the guide marks the 400¢/bu and 90 bu/ac figures as estimate/low. **Negative:** a `usda_nass`-backed field is not mislabelled as estimate. |

## Resolved since prior audit

The prior report in this folder was treated as a historical lead only. The following
prior findings are **resolved in current source** and are **not re-reported as open**:

- **Prior OA-02 (0.85 final stand not applied to yield).** Now live:
  `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` computes
  `yieldPopulationFactor = planterPopulationFactor * crop.planting.typical_final_stand_fraction`
  (lines ~1025–1026) for **all** crops; `src/farmbench/engine/crop-zone-commit.ts` and
  `src/farmbench/engine/crop-zones.ts#plantZone` pass `finalStandFraction` for zoned stands.
- **"No co-op or CSA oats outlet" (partial resolution).** `food_hub` now includes oats,
  providing a direct premium channel. The `coop_contract` and `direct_csa` omission is
  reported above as OA-02 (narrowed, not a full resolution).
- **Advisory legacy stress helper.** `waterStressKyDiagnostics` is now called from
  `observe-alerts.ts`, `observe-views.ts` and `tools/registry/observability.ts`, so water
  stress reaches published diagnostics. (Prompt "Current implementation notes".)
- **Caller-controlled sale pricing.** `settledLotPriceCents` is the sale authority; no
  caller price reaches cash at `sell_spot`, specialty, direct, elevator or forward paths.
- **`MULCH_BONUS_CROPS`.** Now in `timing-curves.ts` and consumed at harvest by
  `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (~line 999).
- **Grain handling profile resolution.** `grainHandlingCropIdFor` resolves oats' 32 lb/bu
  profile rather than a missing-profile default (resolved; confirmed current source).

## Not a finding (verified live, source-verified)

- The 16% severe-moisture gate is enforced at `sell_spot` via
  `elevatorMoistureDisposition` → `ELEVATOR_REJECTED` with `dry_batch` as enabling tool.
- The 32 lb/bu test weight drives `mycotoxinCoefficientForProfile`
  (`Math.min(1.6, 50/testWeight)`), `grainTestWeightBand`, `harvestGradeForCrop`,
  seeding conversion and the grain-handling shrink profile.
- The nurse-crop companion role is a persisted state seam (`INTERCROP_PROFILES.oats_nurse`,
  `plant_intercrop`), not a catalog label.
- Straw byproduct lot is minted at harvest with a deterministic id and own quantity;
  `stubble_crop` changes residue recovery.
