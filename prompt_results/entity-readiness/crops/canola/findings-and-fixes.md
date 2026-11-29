# Findings and fixes — Canola/rapeseed (spring type) (`canola`)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

Current finding count: **4** (resolved findings are listed separately and are not counted).

## Ranked findings (current)

### F-CAN-01 — High: Legacy optimal planting day is about a month before the catalog optimum

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `timing-curves.ts#PLANTING_SLOPES.canola.optimalDay=67` (`:77-84`) with a self-contradicting comment claiming 'midpoint DOY 67 (Apr 8)' while DOY 67 is Mar 8; `canola.json` optimal window is Apr 1-15 (DOY 91-105, midpoint 98). Canola has no calibrated group (`calibratedPlantingCropForCrop`, `:390-401`), so `plantingDateYieldFactor` applies a ~7% loss inside the published optimum.

**Fix**: Set `PLANTING_SLOPES.canola.optimalDay` to the Apr 1-15 midpoint (DOY 98) and correct the comment.

**Positive regression scenario**: An Apr 8 planting receives no timing penalty.

**Negative regression scenario**: A Mar 8 planting is penalised as early.

### F-CAN-02 — Medium: Legume-credit exclusion correct but Ky drought response absent

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS:571-578` contains only canola and is consumed by `refinedRotationQualityFactor:582`; `crop-nutrients.ts:104` gates N credit. `WATER_STRESS_KY:190-210` has no canola key and `waterStressCropIdFor:215-237` returns undefined, so no Ky overlay applies.

**Fix**: Add an explicit crop Ky band and map it in `yield.ts#waterStressCropIdFor` so drought reaches yield.

**Positive regression scenario**: A flowering ET deficit cuts canola yield.

**Negative regression scenario**: The legume-credit exclusion still holds after a soybean predecessor.

### F-CAN-03 — Medium: Oilseed harvest moisture ceiling uses grain default 15.5%

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `crop-quality.ts#grainMoistureBandsForCrop:1759-1773` filters `handling_class === 'grain'` only. Canola is `oilseed` (50 lb/bu, ideal 8-9%, safe 8-10%, severe 13%) in `grain-handling.json`; `crop-completion-harvest.ts:1119` passes the ceiling in.

**Fix**: Include `oilseed` in `crop-quality.ts#grainMoistureBandsForCrop`'s profile filter so the published ceiling governs the grade.

**Positive regression scenario**: An in-band 9% oilseed lot reaches its top grade.

**Negative regression scenario**: A damp 13% oilseed lot is high-moisture graded and docked.

### F-CAN-04 — Low: Pollination and pounds/bushel settlement not runtime-probed

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `bees.ts#POLLINATION_EFFECT_SENSITIVITY.fs25_boosted=0.5` (`:500`) with live `canonicalPollinationFactor` in `crop-completion-harvest.ts:1004`; observation publishes pollination status. No fixed-seed probe measured paid-hive ROI or 1,050¢/bu realisation.

**Fix**: Run an authorised fixed-seed playthrough and assert the stated unit/binding/regrade outcome.

**Positive regression scenario**: A paid hive raises realised yield and cash beyond its cost.

**Negative regression scenario**: No hive leaves measurable money on the table.

## Now-fixed / resolved (no longer reproduce)

None from the prior audit remain unresolved; see the items below.

## Now-fixed items (verified against current source)

- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- The negative legume-credit claim is explicitly enforced (`crop-quality.ts:571-578`, `crop-nutrients.ts:104`), not a broad oilseed match.
- The 0.65 stand fraction and 50 lb/bu oilseed profile are live (`crops/canola.json`, `grain-handling.json`).
- `fs25_boosted` pollination has live callers (`bees.ts:500,516`, `crop-completion-harvest.ts:1004`).
- `canola_oil` identity-preserved programme resolves to an approved SKU (`specialty-contracts.ts:851`).
- `storage_sensitive` mirror now includes canola (`catalog/crops.ts:250-261`).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
