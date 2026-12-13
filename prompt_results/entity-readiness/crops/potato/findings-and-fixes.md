# Potato (`potato`) - findings and fixes

Severity-ranked and source-derived. None is runtime-probed. IDs are local to this audit (POT-nn).
No source, test, catalog, configuration or `lat.md/` file was modified.

---

## POT-01 - A zoned potato lift mints a bushel-unit lot that root storage refuses

- **Severity:** High
- **Location:** `src/farmbench/engine/crop-zone-commit.ts` (`plantZone(...)` calls for non-flower crops pass no
  `yieldUnit`; the flower branch is the only one that sets one); `src/farmbench/engine/crop-zones.ts:563`
  (`yieldUnit: input.yieldUnit ?? 'bu'`); `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`
  (`unit: stand.yieldUnit`); `src/farmbench/tools/registry/storage.ts#store_root_crop` (`INVALID_ROOT_UNIT`
  unless cwt/t/short_ton).
- **Claim vs current source:** A potato zone planted through `plant_field` with `zoneId`/`zones[]` gets a
  stand with `yieldUnit: 'bu'`, because only flower crops pass a catalog unit. The zoned harvest now runs the
  shared quality overlay (`harvestQualityOverlay` -> `potatoCureOutcome`, `storageQuality`), but the lot is
  still minted in `bu`. `store_root_crop` then refuses it with `INVALID_ROOT_UNIT`. Grain test-weight and
  moisture-band math also run against a `bu` potato stand. The opening scenario is zoned, so the default
  path can reach this.
- **Why it matters:** The advertised cellar loop is unreachable for a zoned potato lot; the cwt yield basis
  is mislabelled and the lot cannot be cured/stored even though its cure grade was computed.
- **Fix:** In the zone planting branch pass the catalog yield unit for every crop
  (`catalogCrop?.yield_ceiling?.unit.split('/')[0]`), not only flowers, and assert at zoned harvest that a
  root-handling crop's stand unit is a root weight unit. Add a `ZONE_HARVEST_UNSUPPORTED` refusal with an
  `enablingTool` only if some crop genuinely cannot settle a zone.
- **Positive regression scenario:** Plant a potato zone and lift it; the lot is `cwt`, carries
  `curingDays`/`storability`, and `store_root_crop` accepts it.
- **Negative regression scenario:** A corn zone lift still mints `bu` and is unchanged; a whole-field potato
  lift is unchanged.

---

## POT-02 - The cure window is a static grade input, not a temporal cure clock

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` (curingDays from harvest soil
  temperature, not the documented 13-16 C cure band); `#advanceStoredCropQuality` has no cure-elapsed state;
  `src/farmbench/tools/registry/storage.ts#store_root_crop` uses `curingDays` only as the clamp default;
  `catalog/data/grain-handling.json` barley notes for potato: "Cure wounds at 10-15 C and 95% RH for 10-14
  days before cooling" (the prompt states 13-16 C).
- **Claim vs current source:** `curingDays` is computed at harvest and recorded, but no persisted cure
  start/complete day exists and no pass withholds sale or the cellar multiplier until cure completes.
  `advanceStoredCropQuality` applies rot from the first stored night. Holding at the documented cure
  temperature is priced as out-of-band warm by `rootCellarConditionMultiplier` (band 4-10 C), so a correct
  cure looks like bad storage, and skipping the cure entirely carries no distinct penalty.
- **Why it matters:** Cure is a real management decision; here it is instantaneous and unmanaged, and the
  documented cure band conflicts with the storage band.
- **Fix:** Persist `cureStartedDay`/`cureCompletedDay` on `InventoryStorageQualityState` at harvest, count
  elapsed cure days in `advanceStoredCropQuality`, apply a cure-phase multiplier until `curingDays` elapse at
  the documented cure temperature, then transition to the 4-10 C storage band. Publish cure progress in
  `get_storage_status`/`potatoStorageHoldingWindow`. Reconcile the 10-15 C and 13-16 C statements to one
  published band.
- **Positive regression scenario:** Storing a lot the day it is lifted shows a "cure incomplete" advisory and
  a higher early rot multiplier until day 14, then a step down.
- **Negative regression scenario:** A lot held 14+ days before storage enters the cellar at the protected
  multiplier with no double penalty.

---

## POT-03 - Potato outlet refusal matrix is advisory only

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts` (`potatoGradeAdvisory` attached as data);
  `src/farmbench/engine/crop-quality.ts#POTATO_GRADE_OUTLET_ROWS` (`processor: sample -> refuse`);
  `#cropQualitySaleOverlay` (`advisoryOnly: true`).
- **Claim vs current source:** The matrix says a processor refuses a `sample` potato lot, but settlement only
  attaches the decision as a disclosure field. No refusal is raised, so a sample lot can be sold to a
  processor that the published matrix says refuses it.
- **Why it matters:** An advertised refusal is not consequential; the sale is economically optimistic.
- **Fix:** Before `postSpecialtySettlement`, branch on `potatoOutletGradeDecision(outletId, grade)`:
  `refuse` returns a `CROP_QUALITY_REFUSED`-style code with an enabling tool, and `discount` applies a
  bounded extra haircut.
- **Positive regression scenario:** A `sample` potato lot to `processor` is refused with a specific code.
- **Negative regression scenario:** A US No. 1 lot to `processor`, or a sample lot to `food_hub`, still
  settles.

---

## POT-04 - A generic planter is accepted for potato planting

- **Severity:** Medium
- **Location:** `src/farmbench/engine/scheduler/machine-capability.ts` (the scoped-planter check only constrains a planter with a non-empty `crop_scope`); `catalog/data/equipment.json` (`planter_8row`/`planter_16row` crop_scope `[]`, `potato_planter_4row` scope `['potato']`).
- **Claim vs current source:** Harvest correctly requires the scoped root lifter, but planting accepts the universal row-crop planter because an empty scope is treated as unrestricted. The prompt names "using a generic planter instead of the crop-scoped machine" as worst practice; nothing prices or blocks it.
- **Why it matters:** The crop-scoped capital decision only binds on one side of the cycle; potato seed-piece metering and depth are not distinguished from row-crop planting.
- **Fix:** For root/tuber crops require a planter whose catalog scope covers the crop (mirror the root-crop harvest gate), returning `CROP_SCOPE_MISMATCH` with `enablingTool: buy_machine` when only a generic planter is bound.
- **Positive regression scenario:** Planting potato with `planter_8row` is refused; `potato_planter_4row` succeeds.
- **Negative regression scenario:** Planting corn with `planter_8row` is unchanged.

---

## POT-05 - `deliver_to_coop` refuses root lots with a generic validation error

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/community.ts#deliver_to_coop` (`if (lot.unit !== 'bu') return VALIDATION_ERROR`).
- **Claim vs current source:** Potato lots are `cwt` (sugar beet `t`); the dedicated co-op delivery tool accepts only bushel grain. Root crops must use `sell_direct` on the co-op channel instead, but the agent sees a generic `VALIDATION_ERROR` that looks like an invalid lot.
- **Why it matters:** The agent-facing co-op path is inconsistent for a specialty crop the co-op is meant to buy.
- **Fix:** Accept `isRootWeightUnit(lot.unit)` and route root quantities through `settledLotPriceCents` with the same capacity/standing gates, or reject with a specific `ROOT_LOT_USE_SELL_DIRECT` code and `enablingTool: 'sell_direct'`.
- **Positive regression scenario:** A `cwt` potato lot can be delivered to the co-op and posts cash once.
- **Negative regression scenario:** A bushel grain lot settles exactly as before.

---

## POT-06 - PVY and blackleg are advisory profiles with no grade channel or spray window

- **Severity:** Medium
- **Location:** `src/farmbench/engine/pests.ts#PEST_PROFILES` (`potato_pvy`, `potato_blackleg`, `provisional: true`, with an in-source comment that grade effects "need a dedicated persisted pressure channel and are not claimed"); `#CROP_SPRAY_WINDOWS.potato` (late blight only).
- **Claim vs current source:** The prompt expects late-blight/PVY/blackleg spray windows to be real label-compliant gates. PVY and blackleg exist only as advisory pressure/treatment readouts; no persisted pressure channel reaches grade, and no spray-window rule is published for them.
- **Why it matters:** Two named potato diseases have no consequential loop; an agent can neither manage them nor see a grade effect.
- **Fix:** Add a persisted disease-pressure channel on the stand/lot for PVY and blackleg, extend `CROP_SPRAY_WINDOWS` with their windows and action thresholds, and fold the pressure into `potatoCureOutcome`/harvest grade. Until then, label them advisory explicitly in the guide.
- **Positive regression scenario:** High PVY pressure with no rogueing/spray lowers the seed or table grade.
- **Negative regression scenario:** Late-blight pressure and its window are unchanged.

---

## POT-07 - `rootHoldingDays` collapses the 7-14 day potato window into 11 days

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-quality.ts#rootHoldingDays` (`Math.round(clamp((hours.min + hours.max) / 48, 10, 30))`).
- **Claim vs current source:** The profile is 168-336 h (7-14 d) but the function averages and clamps to 11 days; the 7-day lower and 14-day upper bounds are lost, and the clamp forces every root crop to at least 10 days.
- **Why it matters:** Holding alerts and cellar rot timing key off one averaged number.
- **Fix:** Return `{ minDays, maxDays }` and use `maxDays` for hard alerts, `minDays` for the optimal window; at minimum clamp to `[7,30]` for potato.
- **Positive regression scenario:** A lot held 8 days raises no hard alert but is flagged past the optimal 7-day point at 10.
- **Negative regression scenario:** Sugar beet (20 d) is unchanged.

---

## POT-08 - Documented `pollination_dependent` identity is absent

- **Severity:** Low
- **Location:** `catalog/data/crops/potato.json` (`flags: ["root_crop","row_crop"]`, `pollination_effect: null`); `src/farmbench/engine/bees.ts#CROP_POLLINATION` has no potato row.
- **Claim vs current source:** The prompt describes a `pollination_dependent` (fs25_boosted) flag; the catalog has neither the flag nor an effect, and no pollination channel reads potato, so `harvestPollination` is neutral.
- **Why it matters:** Documentation drift only; tuber yield is vegetative, so no capability is lost, but an agent reading the prompt expects an interaction that does not exist.
- **Fix:** Correct the documented identity to `root_crop, row_crop` with `pollination_effect: null`; if a boost is intended, add the flag, effect and `CROP_POLLINATION.potato` row together (the loader enforces flag/effect agreement).
- **Positive regression scenario:** Catalog parse succeeds and `pollinationSensitivity('potato')` stays 0.
- **Negative regression scenario:** Adding only a flag without an effect still fails the loader check.

---

## POT-09 - No flowering/tuber-bulking heat rule for potato

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` (no potato branch); `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` (potato absent).
- **Claim vs current source:** The prompt lists heat as a bad-season driver, and potato's 29 C GDD upper bound only caps thermal time. No flowering or tuber-bulking heat loss exists, so a hot bulking period is not priced as heat stress.
- **Why it matters:** Heat is a documented potato risk; the current model prices it only indirectly.
- **Fix:** Add a potato heat rule (tuber initiation/bulking stage, threshold near 29 C) and map it in `floweringHeatGroup`.
- **Positive regression scenario:** A >29 C bulking stretch lowers yield or grade.
- **Negative regression scenario:** Blight and water-stress pricing are unchanged.

---

## POT-10 - The 0.8 contract fallback at harvest has no cash outlet for a strict-contract crop

- **Severity:** Low
- **Location:** `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` (barley...), `#CONTRACT_SALE_STRICT_CROPS` (`potato`, `pumpkin`), `#CONTRACT_FALLBACK_FACTOR` (0.8); `src/farmbench/engine/crop-completion-harvest.ts` (`contractFactor`); `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`contractSaleMode` -> `no_contract` refusal).
- **Claim vs current source:** Harvest prices an unsigned potato lot at 0.8 of contract value, but every shared outlet refuses an unsigned potato lot (`contractSaleMode` returns `no_contract` for strict crops). The priced fallback lot therefore has no sale path; only signing a contract releases it.
- **Why it matters:** The harvest and sale authorities disagree about what an unsigned lot is worth; book value implies a market that the sale gate denies.
- **Fix:** Either allow strict crops a spot/feed outlet at the 0.8 fallback (with an explicit code), or stop applying the 0.8 value at harvest for strict crops and publish the lot as unsellable-until-contract.
- **Positive regression scenario:** An unsigned potato lot can be liquidated at the published 0.8 fallback through one named outlet.
- **Negative regression scenario:** A signed potato lot still settles at contract value; a barley lot keeps its existing spot fallback.
