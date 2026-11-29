# Findings and fixes — Sunflowers (`sunflower`)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

Current finding count: **4** (resolved findings are listed separately and are not counted).

## Ranked findings (current)

### F-SUN-01 — Medium: Oilseed harvest grade ceiling falls back to the grain default

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `crop-quality.ts#grainMoistureBandsForCrop:1759-1773` filters `handling_class === 'grain'` only and returns `gradeCeilingPct: Math.min(15.5, idealMax ?? 15.5)`. Sunflower is `oilseed` (28-32 lb/bu, ideal 8-10%, severe 15%) in `grain-handling.json`; `crop-completion-harvest.ts:1119` passes that ceiling to `harvestGrade`.

**Fix**: Include `oilseed` in `crop-quality.ts#grainMoistureBandsForCrop`'s profile filter so the published ceiling governs the grade.

**Positive regression scenario**: An in-band 9% oilseed lot reaches its top grade.

**Negative regression scenario**: A damp 15% oilseed lot is high-moisture graded and docked.

### F-SUN-02 — Medium: No sunflower Ky entry means no ET-deficit drought overlay

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `yield.ts#WATER_STRESS_KY:190-210` has no `sunflower` key and `waterStressCropIdFor` (`:215-237`) does not map sunflower, so `agronomy.ts:150-164` leaves the legacy water value unchanged. (`sunflower_flowers` has a Ky band but that is the ornamental crop.)

**Fix**: Add an explicit crop Ky band and map it in `yield.ts#waterStressCropIdFor` so drought reaches yield.

**Positive regression scenario**: A seed-fill ET deficit cuts sunflower yield.

**Negative regression scenario**: An unmapped crop still falls back safely without a harsh default.

### F-SUN-03 — Medium: US No.1 grade unreachable at the 28-32 lb/bu oilseed band

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `harvest.ts#harvestGrade:188` hardcodes US No.1 at `testWeight >= 58`; `crop-quality.ts#grainTestWeightBand:1798-1810` derives an oilseed band with max 32 for sunflower.

**Fix**: Give the low-test-weight band its own top-grade ladder or normalise the realised test weight to the crop band in `crop-quality.ts#grainTestWeightBand` / `harvest.ts#harvestGrade`.

**Positive regression scenario**: A high-quality sunflower lot at 32 lb/bu reaches its top published grade.

**Negative regression scenario**: A light lot below 28 lb/bu is docked.

### F-SUN-04 — Low: Pounds-denominated price not runtime-probed

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `sunflower.json#base_price.unit='lb'` (25¢/lb) and `yield_ceiling` 2,200 lb/ac are source-verified; `market-sale-paths.ts#settledLotPriceCents:205` prices persisted lots per unit; no dispatcher probe confirmed pounds x cents.

**Fix**: Run an authorised fixed-seed playthrough and assert the stated unit/binding/regrade outcome.

**Positive regression scenario**: Clean lot cash equals 2,200 lb/ac x acres x 25¢ less published charges.

**Negative regression scenario**: A bushel conversion yields a different value and fails the unit check.

## Now-fixed / resolved (no longer reproduce)

None from the prior audit remain unresolved; see the items below.

## Now-fixed items (verified against current source)

- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- The prompt's `MULCH_BONUS_CROPS` caution is resolved: the set is in `timing-curves.ts:1066-1075` and consumed at `crop-completion.ts:834`.
- Pollination is `fs25_boosted` with live callers: `bees.ts#POLLINATION_EFFECT_SENSITIVITY:500` / `#CROP_POLLINATION.sunflower:517`, `agronomy-field-weather.ts#canonicalPollinationFactor`, `crop-completion-harvest.ts:1004`.
- Shared Sclerotinia with dry_bean is explicit in `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1311` with a 2-year interval (`:1320`).
- 28-32 lb/bu oilseed profile and 2,200 lb/ac / 25¢/lb pound units are persisted and settled (`grain-handling.json`, `crop-completion-harvest.ts:408-414,1311`).
- `sunflower_oil` identity-preserved programme resolves to an approved SKU (`specialty-contracts.ts:785`).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
