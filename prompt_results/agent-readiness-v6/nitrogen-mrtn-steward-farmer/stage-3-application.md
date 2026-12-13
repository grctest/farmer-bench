# Stage 3 - Application

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365.
Runtime not re-probed. Evidence class: source-verified.

## Soil test

- `soil_test` is registered in `fieldWorkToolEntries`
  (`src/farmbench/tools/registry/field-work.ts:1032`), phase `*`, schema
  `schemaWithExtraArgs('soil_test','field_work',{samplingConditions})`
  (`field-work.ts:1038-1066`). The fallback table carries
  `samplingMode`, `sampling_mode`, `zoneId`, `zone_id`, `workerId`, `worker_id`,
  `fieldId`, `field_id`, `yearIndex` (`input-schema-fallbacks.json`).
- Handler (`field-work.ts:1067-1330`): standard or precision-grid modes
  (`:1117-1130`), zone id validated (`:1095-1106`), seed required
  (`:1107-1114`), `createSoilTestRecord` with a deterministic id
  `ST-<field>-<year>-<day>-<n>` (`:1149-1160`), $15/composite cash posting
  (`:1240-1255`), optional worker hours/fatigue (`:1162-1230`), precision-grid
  prescriptions (`:1259-1263`).
- Delayed results: `soilTestResultAvailable`
  (`src/farmbench/engine/soil-test.ts:440-448`) gates availability by
  `availableAt`; the read tools and the fertilizer builder both filter on it
  (`observe.ts:753-758`, `registry-work-orders.ts:1442-1447`).
- Caller `samplingConditions` are parsed for shape only; the engine derives the
  actual conditions from state, seed, water and weather
  (`field-work.ts:1129-1140`) - caller values cannot choose the sample result.

## Inputs and fertilizer orders

- `order_input` (`src/farmbench/tools/registry/inputs.ts:158`), phase `M/A/E`,
  orders catalog-priced product for next-morning delivery; unknown product or
  supplier returns `UNKNOWN_ID` (`inputs.ts:173-186`).
- `fertilise_field` (`field-work.ts:588`), phase `M/A/E`; handler
  `createFertilizerWorkOrder` (`registry-work-orders.ts:1190-1786`).
  - Product must exist, be a fertilizer with lb unit and a known nutrient basis
    (`:1213-1237`).
  - Rate from the caller or a planned zone prescription (`:1266-1295`).
  - Max-rate cap `fertilizerMaxRateLbPerAcre` (`:1295-1314`); N cap is 250 lb/ac.
  - Top-dress cutoff (`:1328-1366`, per-zone at `:1568-1590`).
  - Expired stock (`:1368-1395`).
  - Inventory reservation across non-terminal fertilizer orders vs available lb
    lots (`:1599-1628`) returns `INSUFFICIENT_INVENTORY`.
  - Machine/operator activation through `maybeActivateCropWorkOrder(..., {requireRunnable:true})`
    (`:1674-1677`, `:2615-2635`); a capacity failure leaves the order QUEUED
    (`:2598-2603`).
- Completion (`src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder`,
  `:540-...)` consumes inventory, posts the expense, converts the nutrient-basis
  rate through `fertilizerNutrientApplication` (`fertilizer.ts:50-85`), applies
  `applyNutrients` (`soil.ts:683-692`) and acidifies pH for N
  (`crop-operations.ts:585-600`).

## Lime

- `apply_lime` (`field-work.ts:607`), handler `createLimeWorkOrder`
  (`src/farmbench/tools/registry-work-order-lime.ts:30-...`): product must be a
  soil amendment priced per ton (`:41-59`), rate (0,10] t/ac (`:60-79`),
  inventory check (`:103-110`), owned spreader with `fertilize` capability and
  `lime_spreader_kit` (`:112-165`), pH ceiling (`:166-173`).
- Completion applies `applyLime` scaled to the treated share
  (`crop-operations.ts:746-762`) and posts inventory expense (`:763-779`).

## Verified defects in this stage

- **N29-R8 (Low):** lime completion consumes lots by hardcoded
  `lot.productId !== 'lime'` (`crop-operations.ts:716-717`) while booking
  validates the caller's `productId` (`registry-work-order-lime.ts:41-59`). A
  different ton-priced soil amendment would pass booking against its own
  inventory and then consume lime at completion (or throw
  `lime work order ... exceeded reserved inventory`).
- **N29-R5 (Medium):** `soil_test`'s immediate nitrate crediting
  (`field-work.ts:1266-1300`) is effectively dead because a fresh test's
  `availableAt` is in the future, and the Night `settleSoilTestNitrateCredits`
  (`soil-test.ts:527-...` via `strip-trials.ts:332`) is what actually books the
  test nitrate into the soil. The MRTN readout and builder then subtract the
  same test as a rate credit. This is not proven double counting - the rate
  credit represents nitrate already present - but no documented
  no-double-count rule exists, unlike the soybean embedded credit.

## Stage verdict

**Partially functional.** The soil-test, input-ordering, fertilize and lime
paths are registered, reachable in `M/A/E`, validated, and mutate state through
real handlers. The lime product mismatch is a narrow integrity defect, and the
nitrate-credit bookkeeping lacks a documented rule.
