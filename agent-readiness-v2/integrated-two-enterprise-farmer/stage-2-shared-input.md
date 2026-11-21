# Stage 2 — Shared input (does the receiving domain actually read it?)

The defining test of a two-enterprise loop: one domain produces an input and the other must **read it in settlement**, not just record a notice. Both routes are traced: hay into the ration, and hives into crop yield.

## Intended behavior

`lat.md/crops.md#Forage enterprise` says `baleForage` mints a provenance lot and an ordinary `hay` inventory lot "so existing ration paths consume it without a parallel feed economy"; `setForageBudget` records head-day intent and `forageCoverDays` reports cover. `lat.md/livestock-systems.md#Nutrition and growth` and `lat.md/crops.md#Intercropping and polyculture` say `evaluateRation` scores a mix against phase needs and `grazeCoverCrop` turns standing forage into herd feed and manure. `lat.md/livestock.md#Apiary` says `pollinationFactor` converts effective hives into crop benefit under weather and placement constraints. `lat.md/livestock.md#Apiary` also notes `bloomBonusForField` over a forage-cut window.

## Route A — cattle + crop forage

### What works now

- **`manage_pasture cut` mints a real hay lot.** Seed-1 probe: `assign(acres:10)` → `forageKgHa: 1500`; `cut(forage:'hay')` → `OK`, `harvestedKg: 11976`, `valueCents: 215568`, lot `L-PASTURE-0-1-5`, present in `state.inventory` (`src/farmbench/tools/registry/field-work.ts:897-960`).
- **Feeding is a real state mutation.** Probe: `manage_livestock feed` on `H-001` with `L-PASTURE-0-1-5`, `quantityKg:100` → `feedReserveKg: 100`, `feedReserveValueCents: 1440`, persisted `feedLot.components`, `evaluateRation` called at `src/farmbench/tools/livestock/registry-livestock.ts:269` and again in the nightly husbandry pass. The receiving domain does read the lots.
- **`grazeCoverCrop` is a real cross-domain mutation** writing soil N, reducing `forageKgHa`, and adding `herd.feedReserveKg` (`src/farmbench/engine/intercropping.ts`, `src/farmbench/engine/livestock-tick.ts`), wired to `graze_cover_crop` (`src/farmbench/tools/registry/intercropping.ts`).
- **Crop→apiary seam is real.** `manage_pasture cut` writes `field.lastForageCutDay`, and `bloomBonusForField` reads it over a 45-day window (`src/farmbench/engine/apiary-quality.ts:411-431`, called at `src/farmbench/engine/bees.ts:524-534`), reducing nectar after a cut.

### What is broken or missing now

1. **The forage seam is not state-driven (IE-5 STILL-OPEN).** `evaluateRation(speciesId, components)` is pure over a `string[]` with no `FarmState`/inventory access (`src/farmbench/engine/livestock-ration.ts:142`). `feedLivestock` requires an explicit `inventoryLotId` and defaults `components` to `[lot.productId]` (`src/farmbench/tools/livestock/registry-livestock.ts:225-268`), so an agent that omits the other components gets a lower output multiplier. The handoff is a manual inventory lookup, not an automatic settlement.
2. **Cover days are advisory with a ~100x-small constant (IE-5).** `HAY_KG_PER_HEAD_DAY = 0.03` (`src/farmbench/engine/forage.ts:73,578-582`); `setForageBudget` only writes a budget record (`:531`), read by alerts (`:622-629`) and observation — no purchase or ration effect.
3. **Cross-species hay triggers a failure-code mutation (IE-15 NEW).** Feeding the opening layer herd hay returned tool code `SPECIES_CROSS_USE` while the probe confirmed the feed reserve was committed (100 kg / 1440¢). `feedLivestock` mutates state and then returns the feed hazard code as the tool code (`src/farmbench/tools/livestock/registry-livestock.ts:402-411`; hazard set at `src/farmbench/engine/livestock-ration.ts:264-274`). The dispatcher surfaces `ok:false` for a committed mutation, so an agent may retry and double-feed.
4. **Cover-crop grazing still adds unvalued kg, diluting feed quality (IE-14).** `grazeCoverCrop` updates `feedReserveKg` without `feedReserveValueCents`; the nightly feed-quality report divides value by kg.
5. **Dead calibration data (IE-14):** `INTERCROP_PROFILES[*].nitrogenCreditKgHa` is now consumed by `terminateIntercrop` (per `lat.md/crops.md#Intercropping and polyculture`), but `ForageLotRecord.depleted` is still never set true, and two hay economies (`manage_pasture cut` vs `baleForage`) use different valuations.

## Route B — bees + crop pollination

### What works now

- **`manage_bees establish` + `place` mutate real state.** Probe: `establish` → colony `B-001` (health 80, population 20000); `place(colonyId:'B-001', site:'near_bloom', fieldId:'F-001')` → `OK`, `placementFactor: 1.15`, persisted on the apiary entry (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:39-160`).
- **Pollination is a real yield factor when read.** `agronomy.ts:402-407` computes `effectiveHives`, `:596-605` calls `pollinationFactor` while a stand is flowering, and the result flows into biological yield (`src/farmbench/engine/phenology.ts:312-334`). Factor ranges ±15% pumpkin, ±10.5% canola/sunflower/potato, ±3.75% soybean (`src/farmbench/engine/bees.ts:285-299`). Pollination contracts settle real cash (`src/farmbench/engine/bees.ts`, contract system).
- **Provider schemas no longer block placement (IE-1 FIXED).** `site`, `colonyId`, `hiveCount` are in the merged fallback keys.

### What is broken or missing now

1. **`pollinationFactor` is gated by a binary rain switch (IE-7 STILL-OPEN).** `forageWeatherFactor(precipMm)` returns `1` only when `precipMm === 0` (src/farmbench/engine/bees.ts:339-347), and `agronomy.ts:602-604` passes actual precipitation with a drought override. Any rain on a flowering tick forces the minimum factor regardless of hive count/placement; honey uses the calibrated `forageIndex` instead — two inconsistent weather models.
2. **Contract hives provide zero on-farm yield benefit (IE-7).** `agronomy.ts:402-407` passes `rentedColonyIds` as exclusions to `effectiveHives`, and `effectiveHives` skips them (`src/farmbench/engine/bees.ts:382-395`). Pollination contracts and own-crop yield are mutually exclusive for the same hive.
3. **Only five crops respond at all (IE-7).** `CROP_SENSITIVITY`/`REQUIRED_HIVES_PER_ACRE` list five crops (`bees.ts:285-299`); others get factor 1.
4. **`fieldPestQuality` never reads bee state.** It is a function of pest pressure, spray, events, resistance, weed seedbank, beneficials and wildlife (`src/farmbench/engine/agronomy.ts`, `lat.md/precision-agronomy#Beneficial insects`); there is no bee→pest shared input.

## Verification

Seed-1 probes confirmed: real hay lot minted and committed to feed reserve; bees placed with `placementFactor: 1.15`; `apply_manure` on beef → `UNSUPPORTED` (stage 4); exported schemas carry seam args. No live model provider used.

## Exact fixes

- Add `homeGrownRationComponents(state)` in `src/farmbench/engine/forage.ts` and union it into `components` in `feedLivestock` (`registry-livestock.ts:261-268`); auto-select `L-FORAGE-*`/`L-PASTURE-*` lots and carry `valueCents` into `feedReserveValueCents`.
- Replace `HAY_KG_PER_HEAD_DAY` with a catalog/species-aware demand (or rename the view `forageCoverIndex`); set `feedReserveValueCents` in `grazeCoverCrop`; consume or delete `ForageLotRecord.depleted`.
- In `feedLivestock`, return a success code for a committed feed and carry hazard info in `data` only (IE-15); let the agent choose `rationId`/`components` to avoid `SPECIES_CROSS_USE`.
- Replace `forageWeatherFactor` with a graded function from the temperature/wind/rain inputs already available at `agronomy.ts:592-604`; pass an empty exclusion set at `agronomy.ts:407` (or split dedicated rental/on-farm pools); add sensitivity entries for intended entomophilous crops.
