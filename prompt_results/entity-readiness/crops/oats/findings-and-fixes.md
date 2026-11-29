# Findings and fixes — Oats (`oats`)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

Current finding count: **4** (resolved findings are listed separately and are not counted).

## Ranked findings (current)

### F-OAT-01 — High: Straw byproduct recognises other_income at harvest with no buyer

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `crop-completion-harvest.ts:283-312` books an inventory debit plus an `other_income` credit when the straw lot is created; `crop-operations.ts#applyFieldOperationCompletion` (`bale_straw`, `:1795`) repeats it. Income is recognised with no signed buyer.

**Fix**: Defer `other_income` until a straw lot is actually sold; keep only an inventory entry at creation and add a double-count guard in `market-sale-paths.ts#settledLotPriceCents`.

**Positive regression scenario**: Harvest a straw-yielding oat field and assert zero `other_income` until a straw sale settles.

**Negative regression scenario**: Call harvest/bale twice on the same order and assert no second income credit.

### F-OAT-02 — Medium: Calibrated spring-grain soil gate is 3 C, not the 4.4 C catalog base

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain.minSoilTempC=3` (`timing-curves.ts:341-345`); `calibratedPlantingCropForCrop('oats') -> spring_grain` (`:395`) and `calibratedPlantingSoilTempGate` (`:424-436`) are live callers (`crop-zones.ts:351`). `PLANTING_SLOPES.oats.minSoilTempC=4` (`:63`) and `oats.json#gdd.base_c=4.4` disagree.

**Fix**: Set `spring_grain.minSoilTempC` to the published 4 C floor or add per-crop calibrated groups.

**Positive regression scenario**: A 4.5 C seedbed passes for oats.

**Negative regression scenario**: A 3.5 C seedbed is refused for oats.

### F-OAT-03 — Medium: US No.1 grade unreachable for the 32 lb/bu oat band

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `harvest.ts#harvestGrade:172-189` hardcodes US No.1 at `testWeight >= 58`; `crop-quality.ts#grainTestWeightBand:1782-1827` derives 30-32 lb/bu for oats from the grain-handling profile; `crop-completion-harvest.ts:1116-1120` feeds that value in.

**Fix**: Give the low-test-weight band its own top-grade ladder or normalise the realised test weight to the crop band in `crop-quality.ts#grainTestWeightBand` / `harvest.ts#harvestGrade`.

**Positive regression scenario**: A high-quality oat lot at 32 lb/bu reaches its top published grade.

**Negative regression scenario**: A genuinely light oat lot below the crop floor is still docked.

### F-OAT-04 — Low: Advertised stress helpers are advisory without production callers

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `yield.ts#waterStressFactor:89` has no caller; `timing-curves.ts#lodgingLossFactor:694` is called only by a metamorphic check (`validity/metamorphic.ts:120`). Live paths are `etDeficitYieldFactor` and `yield.ts#lodgingStressFactor:167`.

**Fix**: Wire the named helper into the live path or mark it deprecated in the public schema/docs; do not count it as a settlement mechanic.

**Positive regression scenario**: Response is identical whether the helper is called or not.

**Negative regression scenario**: Removing the helper does not change settlement.

## Now-fixed / resolved (no longer reproduce)

None from the prior audit remain unresolved; see the items below.

## Now-fixed items (verified against current source)

- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- The prompt's `MULCH_BONUS_CROPS` caution is resolved: the set is in `timing-curves.ts:1066-1075` and consumed at `crop-completion.ts:834`.
- The 2.5 bu/ac seed rate is converted at 32 lb/bu (`seed-populations.ts#SEED_BUSHEL_CROP.oats` + `core/units.ts#BUSHEL_WEIGHT_POUNDS`), not a per-seed default.
- The oat grain-handling profile (32 lb/bu, 12.5-13% ideal, 12-13% safe, 16% severe) is present in `grain-handling.json`.
- `small_grain` Ky is explicit and consumed (`yield.ts#WATER_STRESS_KY.small_grain` overall 1.0 / boot_anthesis 1.3).
- `food_grade_oats` resolves to an approved SKU (`specialty-contracts.ts:733`); `oats` is in `CONTRACT_DISCOUNTED_CROPS` (`timing-curves.ts:1001`).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
