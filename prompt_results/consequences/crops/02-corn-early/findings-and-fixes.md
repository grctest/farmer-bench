# Findings and fixes - corn (early hybrid)

Severity-ranked. All evidence is **source-verified** unless stated; runtime is **not
re-probed**. Counts: Critical 0 - High 1 - Medium 3 - Low 3.

## Resolved since prior audit

| Prior id | Status | Current evidence |
|---|---|---|
| E-01 unharvested-hybrid carryover unpriced | Still open | `field-history.ts#withPlantingHistoryQuality` (:685) has no production caller; `UNHARVESTED_HISTORY_MARKERS` (:710-714) has no corn entry. |
| E-02 no replant trigger | Still open | `timing-curves.ts#REPLANT_TRIGGERS` (:522-580) has `corn` but no `corn_early`; `crop-zones.ts` :1905-1912 requires `hasReplantTriggerForCrop`. |
| E-03 no harvest-window gate | Still open | `registry-work-order-harvest.ts` enforces the dated window only for dry_bean/sugar_beet/year_offset (:324-360); the zoned path returns at :262. |
| E-04 early planting unpriced | Still open | `calibratedPlantingYieldFactor` (:433-450) accumulates only late tiers; `PLANTING_SLOPES.corn_early.lossPerDayEarly` is unused for calibrated crops. |
| E-05 disease capability not differentiated at crop level | Still open (corrected) | The 55% rating lives only on variety `corn_early_95rm` (`varieties.json`), scaling pest weight by `1 - 0.3*0.55 = 0.835` (`crop-completion.ts` :1061-1071); the crop id has no own disease profile. |
| E-06 0.96 yield factor duplicated in variety and APH | **Invalidated (not a defect)** | Documented intent: `calibrated-finance.ts` :130-133 states the APH is the 195 ceiling times the 0.96 SKU factor; an expected-yield guarantee carrying the same factor is consistent. |

---

## E-01 - Unharvested-hybrid carryover is never priced (High)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `field-history.ts#withPlantingHistoryQuality` (:685, no
  caller), `#UNHARVESTED_HISTORY_MARKERS` (:710-714),
  `#unharvestedCarryoverFitnessFactor` (:766-798); `crop-completion.ts#applyPlantCompletion`
  (:758, :819-831).
- **Caller chain:** plant order -> `applyPlantCompletion` -> carryover factor; history rows only at harvest.
- **Persisted before/after:** hybrid planted and abandoned in year 1 leaves no history row, so year 2 fitness is exactly 1.
- **Ledger/NAV effect:** next-season yield potential not haircut.
- **Severity:** High.
- **Exact fix:** write a planting-history row at stand creation and add the hybrid (or a generic unharvested marker).
- **Positive regression:** plant, skip harvest, cross day 365, replant -> fitness <= 0.94 with a named marker.
- **Negative regression:** a harvested hybrid season has no unharvested haircut.

## E-02 - No replant trigger for the hybrid (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `timing-curves.ts#REPLANT_TRIGGERS` (:522-580),
  `#hasReplantTriggerForCrop` (:592-594); `crop-zones.ts` :1905-1912.
- **Caller chain:** stand telemetry -> replant status -> `replantTriggered` only when a row exists.
- **Persisted before/after:** a crusted hybrid stand below 18,000 plants/ac gets no `replantRecommended` flag and no guidance.
- **Ledger/NAV effect:** the paid replant recovery is not offered; the thin stand continues.
- **Severity:** Medium.
- **Exact fix:** add a `corn_early` row mirroring corn's threshold/target with a deadline inside its earlier window (corn's DOY 145 is past the hybrid's optimum end 125).
- **Positive regression:** a crust-killed hybrid stand reports `replantRecommended: true`.
- **Negative regression:** a healthy hybrid stand reports none.

## E-03 - The hybrid has no harvest-window gate (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `registry-work-order-harvest.ts` :324-360; warning :627.
- **Caller chain:** harvest work-order creation.
- **Persisted before/after:** a mature hybrid can be combined after Oct 15 or in a later year.
- **Ledger/NAV effect:** delayed harvest still pays a reduced price.
- **Severity:** Medium.
- **Exact fix:** apply the dated-window gate to every `date_range` crop, including the zoned path.
- **Positive regression:** booking past Oct 15 returns `OUTSIDE_HARVEST_WINDOW`.
- **Negative regression:** harvest inside Sep 5-Oct 15 is accepted.

## E-04 - Early planting before the hybrid optimum is unpriced (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `timing-curves.ts` :351-359, :433-450; `crop-completion.ts` :815-826.
- **Caller chain:** plant completion -> calibrated factor.
- **Persisted before/after:** planting on warm soil well before Apr 15 costs nothing.
- **Ledger/NAV effect:** frost exposure is unpenalized.
- **Severity:** Medium.
- **Exact fix:** add an early tier to the calibrated window and apply it symmetrically.
- **Positive regression:** plant in early April -> factor < 1.
- **Negative regression:** plant Apr 15-May 5 -> factor 1.

## E-05 - The 55% disease rating is SKU-only (Low)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `catalog/data/varieties/varieties.json` (`corn_early_95rm`),
  `crop-completion.ts#resolveVarietyTraits` (:413-454), pest weight :1061-1071.
- **Caller chain:** seed purchase with the SKU -> `resolveVarietyTraits` -> pest weight.
- **Persisted before/after:** without the SKU the hybrid has no disease differentiation; with it the pest weight is 0.835.
- **Ledger/NAV effect:** disease loss differs only by purchased SKU.
- **Severity:** Low.
- **Exact fix:** either document the SKU-only design on the crop card or add a hybrid pest profile.
- **Positive regression:** the 55% SKU shows more pest sensitivity than a 45% SKU.
- **Negative regression:** identical weather without the SKU gives corn-identical pressure.

## CE-N1 - RMA final-planting date for the hybrid is later than full-season corn and beyond its catalog window (Low)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `calibrated-finance.ts#RMA_CROP_PROFILES.corn_early.finalPlantingDay`
  is `155` (:158) vs `corn` `151` (:143); `timing-curves.ts#FINAL_PLANTING_DAYS`
  (:980-990) feeds `finalPlantingCoverage` (:1019-1029). Catalog windows:
  `corn_early` ends May 25 (DOY 145), `corn` ends Jun 5 (DOY 156).
- **Caller chain:** plant completion -> `finalPlantingCoverage` -> `FINAL_PLANTING_VOID_FACTOR` 0.7.
- **Persisted before/after:** planting the hybrid May 26-Jun 4 is outside the catalog window yet still insured, while full-season corn is uninsured from Jun 1 even though its window runs to Jun 5.
- **Ledger/NAV effect:** 0.7 fitness penalty is applied in the wrong direction for the crop that is supposed to be the early one.
- **Severity:** Low (calibration inconsistency; insurance-oriented).
- **Exact fix:** set the hybrid's final date inside its own catalog window (<= DOY 145) and no later than corn's, or document why RMA dates differ from the catalog windows.
- **Positive regression:** planting the hybrid on DOY 146 voids coverage.
- **Negative regression:** DOY 120 stays covered.

## CE-N2 - Rotation-quality pressure treats `corn` and `corn_early` as different crops (Low)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `crop-quality.ts#rotationPathogenPressure` (:1685-1712,
  host matching via `ROTATION_PATHOGEN_HOST_GROUPS` :1612-1640 with no corn entry),
  `#refinedRotationQualityFactor` (:640-675, `last === cropId` at :647-655).
- **Caller chain:** harvest/quality settlement -> rotation factor.
- **Persisted before/after:** a `corn` season followed by `corn_early` yields no consecutive-crop rotation penalty, while `yield.ts#consecutiveCornSeasons` correctly counts them as continuous corn.
- **Ledger/NAV effect:** a small economic advantage for alternating ids instead of honest rotation.
- **Severity:** Low.
- **Exact fix:** normalize corn-family ids (or add a shared host group) for rotation pressure and the consecutive penalty, mirroring `yield.ts`.
- **Positive regression:** corn then corn_early incurs the same rotation penalty as corn then corn.
- **Negative regression:** corn then soybean keeps the legume credit.

---

## Prior finding re-adjudicated

### E-06 (invalidated) - the 0.96 yield factor in both the variety and the RMA APH

The duplication is documented intent (`calibrated-finance.ts` :130-133): APH is an
expected-yield guarantee, so carrying the same 0.96 as actual yield is consistent.
`RMA_CROP_PROFILES.corn.aphBuPerAcre` is 205. Not a defect.
