# Findings and fixes — `cut_flowers`

Run identity: seed `1`, ruleset `standard`, standard opening, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365/730 days. Evidence classes: **source-verified** (SV), **committed-artifact** (CA), **runtime-probed** (RP, none), **historical** (H). Runtime **not re-probed**; no probe was authorized.

Severity uses the shared contract: **Critical** = state corruption, harness crash, money mint or core-loop blocker; **High** = major missing consequence, exploitable bypass, material compliance or valuation failure; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Resolved since prior audit

Prior reports in this folder are **historical** and establish nothing current. Each of their findings is named here with its current status:

- **Prior F1 (High) — missed cut season writes no carry-over marker: STILL OPEN.** `UNHARVESTED_HISTORY_MARKERS` still contains only `pumpkin` and `dry_bean` (`src/farmbench/engine/field-history.ts:689-693`), so `unharvestedCarryoverFitnessFactor` (`:745-777`) applies no successor haircut to an unharvested `cut_flowers` season. No implementing symbol was added.
- **Prior F2 (Medium) — contamination of stems is not a modeled seam: STILL OPEN.** `evaluateFlowerQuality` (`src/farmbench/engine/flower-quality.ts:85-130`) still has no contamination input; the only flower quality writers are harvest grading and vase-life decay. Cull disposal exists (`flower-enterprise.ts#disposeFlowerLot`), but no flower-specific residue/contamination truth feeds grade or refusal.
- **Prior F3 (Low) — `hold_flowers` is a legacy hint mapped to `hold_produce`: STILL OPEN, and the prior "none required" conclusion is incorrect.** The alias still maps `hold_flowers → hold_produce` (`src/farmbench/engine/enabling-tool-aliases.ts:5`), but `hold_produce` refuses flower lots with `NON_PRODUCE_CROP` because cut flowers are `handling_class: 'ornamental'`, not `produce` (`src/farmbench/tools/registry/storage.ts:3143-3149`; `grain-handling.json:292-294`). The working action is `manage_storage action=hold_flowers` (`storage.ts:2391` → `holdFlowers` at `:1758`). This is now finding F11 below.

No prior finding is resolved by a current implementing symbol.

## Findings (severity-ranked)

### F1 (Critical) — Zoned stand agronomy bypasses every stress, rotation and pollination channel

- **Where:** `src/farmbench/engine/agronomy.ts#createAgronomySystem` zone advance (`advanceAllZones` call, `:2124-2170`); `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (`:686-830`, quality defaults at `:800-820`); `src/farmbench/engine/phenology.ts#advanceCropStandTick` (`:700-828`).
- **Consequence:** the zone advance passes no `quality` object, so `waterQuality`, `nutrientQuality`, `pestQuality`, `physicalQuality`, `managementQuality` are all 1 and `pollinationFactor` is absent. On the default opening field (every opening field carries zones, `scenario.ts#buildOpeningStripZonesForField`), cut-flower water-at-flowering stress, 130 lb N/ac nutrient stress, rotation pathogen pressure, soil-amendment factors and pollination never reach the stand. Only thermal quality and the kill gates remain. This is a core-loop blocker for the neglect-consequence chain.
- **Fix:** in `createAgronomySystem`, compute the same per-zone quality the whole-field branch computes (zone soil water and nutrients via `applyCropNutrientUptake`, `pollinationFactor` with per-zone acres and effective hives, `refinedRotationQualityFactor`/`zonedRotationPenaltyFactor` over the zone history) and pass it as `quality` to `advanceAllZones`; `advanceZoneTick` already forwards `input.quality` (`crop-zones.ts:696`, `:800-820`).
- **Negative regression:** on zoned F-001 plant `cut_flowers`; run a full bloom skipping `irrigate_field`, `fertilise_field` and hives. Assert every `qualityHistory` row has `waterQuality = nutrientQuality = managementQuality = 1` and `cumulativeQuality` is identical to a fully irrigated/fertilized/hived control. (Current: passes as a bypass.) After the fix: the neglected zone must have strictly lower `cumulativeQuality`, a lower florist grade at `harvest_field`, and a stress alert.
- **Positive regression:** same field, on-time `irrigate_field` + `fertilise_field` + hives → full quality, grade ≥ neglected control, no extra ledger mint.
- **Evidence:** SV.

### F2 (High) — Whole-field harvest stamps cooler holding without assigning the lot to the cooler

- **Where:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`heldStorageQuality`, `:1542-1549`); consumed by `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (`linkedCooler` branch `:1296-1332`); `src/farmbench/engine/infrastructure-assets.ts#flowerLotHoldingFailed` (`:554-576`).
- **Consequence:** the minted lot carries 3.5 °C/92.5 % and a stored day but no `storageStructureId` and no cooler capacity consumption. Night decay therefore treats it as cold-held forever, even if `hold_flowers` was never called or the cooler later fails or is sold; `flowerLotHoldingFailed` returns false (no stamped structure), so it can still settle at its premium grade. The cold-chain failure class is unreachable for whole-field lots once a cooler existed at harvest.
- **Fix:** do not stamp holding temperature/humidity at harvest. Mint the lot unheld (as the zoned path does) and require `manage_storage action=hold_flowers` to stamp `storageStructureId` and setpoints, or explicitly assign the lot to the cooler and consume capacity via `flowerCoolerCapacityGate`. In `advanceStoredCropQuality`, read holding conditions only from the linked structure when `storageStructureId` is present; absent a structure, use `no_cooler`.
- **Negative regression:** `harvest_field` without `hold_flowers`; advance three Nights; assert `remainingVaseLifeDays` falls at the 4.75/day no-cooler rate and the sale grade at `sell_direct`/`settle_florist_demand` is the decayed (cull-forced) grade. (Current: decays at 1.0/day and keeps premium grade.)
- **Positive regression:** `harvest_field` then `manage_storage action=hold_flowers` → stamps the structure id, capacity is consumed, decay is 1.0/day, and the grade survives; after a cooler failure the same lot reads `no_cooler` and is refused at premium.
- **Evidence:** SV.

### F3 (High) — Zoned flower harvest has no flower-cooler gate

- **Where:** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` harvest case (`:1006-1273`) versus `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`flowerCoolingGate` block `:1459-1492`).
- **Consequence:** on the default zoned field a cut can settle with no flower cooler at all; the whole-field path pauses the order with `COOLING_REQUIRED` and keeps the stand intact. The zoned path mints the lot and books labour instead. The `COOLING_REQUIRED` consequence is therefore only enforced on the non-default path.
- **Fix:** in the zone harvest commit, before `harvestZone`, call `flowerCoolingGate` when `isFlowerCropId(cropId)` and return the order paused with `pausedReason: COOLING_REQUIRED` and the same notice shape as `crop-completion.ts:1460-1491`.
- **Negative regression:** zoned field, no cooler, `harvest_field` in a June window → assert no new bunch lot, `cutsThisYear` unchanged, order `queued` with `pausedReason = COOLING_REQUIRED`, notice names `build_structure`.
- **Positive regression:** `build_structure structureKind=flower_cooler` → same cut mints one lot and increments the counter.
- **Evidence:** SV.

### F4 (High) — Zoned flower cut bypasses the crew/PPE gate and posts cash labour

- **Where:** `src/farmbench/engine/crop-zone-commit.ts#settleZoneFlowerCutLabour` (`:698-752`); `src/farmbench/engine/labor.ts#postFlowerCutLabour` (`:253-349`); whole-field refusal `src/farmbench/engine/crop-completion.ts:1497-1541`.
- **Consequence:** when `postFlowerCutLabour` refuses (`WORKER_NOT_EMPLOYED`, `PPE_REQUIRED`, `OPERATOR_EXHAUSTED`, `PREREQUISITE`), the zone path posts a cash `labor`/`cash` ledger entry based on `handHarvestLabourRequirementForCrop` and still mints the bunch lot. The whole-field path refuses to mint in the same situation (except the documented owner/crew fallback with an employed crew and stocked gloves). A zoned cut therefore needs no cutter, no gloves and no shift capacity, and pays a large cash charge instead.
- **Fix:** settle the cut labour before minting, and on any refusal return the refusal (paused order + notice with the code and enabling tool) instead of posting a cash fallback; if the owner fallback is intended, gate it exactly like `crop-completion.ts:1509-1517` (employed crew, `cut_gloves` stocked, no bound operator).
- **Negative regression:** zoned field, no employed cutter and no `cut_gloves`, `harvest_field` → assert no lot, no counter change, notice code `WORKER_NOT_EMPLOYED`/`PPE_REQUIRED` with `hire_worker`/`buy_ppe`, and the ledger unchanged. (Current: lot minted and a labour debit posted.)
- **Positive regression:** hire a flower cutter, `buy_ppe` cut gloves, then cut → one `flowerCutLabour` posting, one lot, ledger balanced.
- **Evidence:** SV.

### F5 (High) — Partial florist settlement keeps the sold value on the leftover lot

- **Where:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (`:583-613`), reading `computeNav` inventory (`src/farmbench/engine/scoring.ts:771-773`).
- **Consequence:** the partially taken lot is rebuilt as `{...lot, quantity: leftover, grade: 'cull', storageQuality: {...}}` without prorating `valueCents`. The sold bunches' revenue is posted while their inventory value remains, so NAV counts both; the inflated cull lot then never loses value through decay (a cull's grade cannot fall further, so `keep` = 1, `crop-quality.ts:1339-1362`) and persists to the final scored mark unless sold/disposed. This is a valuation double count on the scored metric.
- **Fix:** prorate the leftover value: `valueCents: Math.round(lot.valueCents * leftover / lot.quantity)` (and carry the corresponding `storageLossPct`), or do not keep a leftover at all: convert the remainder into a paid disposal record instead of silently relabelling it cull.
- **Negative regression:** lot of 3,000 `florist_a` bunches worth `V`; `settle_florist_demand quantity=200` → assert leftover quantity 2,800, grade `cull`, `valueCents = round(V × 2800/3000)`, and `NAV_after = NAV_before + 200 × price − round(V × 200/3000)` (no double count). (Current: leftover value is `V`.)
- **Positive regression:** settle the whole 3,000 → lot removed, cash posted, `NAV_after = NAV_before + revenue` with no retained lot.
- **Evidence:** SV.

### F6 (High) — Pollination never reaches flower grade, and the whole-field cut discards it from yield

- **Where:** `src/farmbench/engine/bees.ts#CROP_POLLINATION` (`cut_flowers: [0.5, light]`, `:637`), `#pollinationFactor` (`:688-713`); `src/farmbench/engine/phenology.ts#advanceCropStandTick` (`:818-824`, pollination only scales `biologicalYieldPerAcre`); `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`:1562-1565`, recomputes biological yield from potential × cumulative quality); `src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality` (`:85-130`, no pollination input); zones never receive a pollination factor (`agronomy.ts:2124-2170`).
- **Consequence:** with zero hives a cut-flower lot can still grade `florist_a`. On the whole-field path pollination is discarded entirely because harvest ignores `stand.biologicalYieldPerAcre`; on the zoned path it is never computed. The catalog's `pollination_dependent` flag and `light` effect have no settlement consequence.
- **Fix:** thread a pollination value into `FlowerQualityInput` and price it in `flowerHarvestGrade`/`evaluateFlowerQuality` (for example bloom count and a yield stress term from `pollinationFactor < 1`), use `stand.biologicalYieldPerAcre` in `applyFlowerHarvestCompletion` rather than recomputing from potential, and compute pollination for zones with their own acres and hive coverage.
- **Negative regression:** plant, provide no hives, cut in-window → assert the lot's grade/yield is strictly below the full-hive control and an observation names the hive deficit.
- **Positive regression:** add/rent hives to reach `requiredHivesPerAcre` → grade/yield returns to the control and no extra mint occurs.
- **Evidence:** SV.

### F7 (High) — Whole-field and zoned lots of the same grade settle at different values

- **Where:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`:1581-1590`, `flowerCutHoursValueFactor`); `src/farmbench/engine/crop-zones.ts#harvestZone` (`:1384-1390`, no hours factor); `src/farmbench/engine/labor.ts#FLOWER_CUT_HOURS_PER_ACRE` (`:19-21`) and `#flowerCutHoursValueFactor` (`:207-215`); `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`:694-708`, book caps payable).
- **Consequence:** a one-acre whole-field cut is booked at 0.667 × reference and a ≥2-acre cut at 0.5 ×, while zoned cuts are booked at 1.0 ×, for the same grade and bunch count. Because every sale pays `min(book, grade-adjusted quote)`, the haircut is realised as cash. Additionally the 18 % `florist_direct` premium (`markets.json:106`) is structurally swallowed for fresh flower lots: the book is minted at the un-premium reference, so `min` always selects the book and only downside reaches cash.
- **Fix:** one valuation authority. Either apply `flowerCutHoursValueFactor` in `harvestZone` too, or remove it from `applyFlowerHarvestCompletion` and charge cut hours only as wages. For the premium, pass `bookValueIsCostBasisOnly: true` for flower lots (the book is a cost basis) or mint the lot at the grade-adjusted channel quote.
- **Negative regression:** cut identical stands on a zone-less field and a zoned field, then `sell_direct channel=florist_direct` both at full standing → assert the same realised cash per bunch. (Current: zoned pays up to 2× whole-field.)
- **Positive regression:** after the fix both paths pay equal cash and the 18 % premium is visible at high standing, with no double posting.
- **Evidence:** SV.

### F16 (High) — The failed-cooler cull override is missing at `sell_direct`

- **Where:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (`flowerLotHoldingFailed(state, lot) ? 'cull' : persistedFlowerSaleGrade(lot)`, `:523-527`); `src/farmbench/tools/registry/market-channels.ts#directSaleEffectiveGrade`/`#finishedGoodSaleGrade` (`:148-200`, `persistedFlowerSaleGrade` only); `src/farmbench/engine/infrastructure-assets.ts#flowerLotHoldingFailed` (`:554-576`).
- **Consequence:** a lot stamped to a failed cooler is refused as cull by the florist demand outlet but can still settle through `sell_direct channel=florist_direct` at its pre-failure `florist_a/b/c` grade (and through the flower cull channel at cull). Two buyers read different truth for the same lot, so the failed-holding consequence can be bypassed by choosing the direct channel.
- **Fix:** apply `flowerLotHoldingFailed` in `directSaleEffectiveGrade` and `finishedGoodSaleGrade` for flower lots (or resolve flower grade through one shared helper that both outlets call).
- **Negative regression:** `hold_flowers` a lot, force the cooler to fail (condition ≤ failed threshold or asset `failed`), then `sell_direct channel=florist_direct` → assert the sale is refused or priced as `cull`, with no `crop_sales` premium credit. (Current: settles at the pre-failure grade.)
- **Positive regression:** serviceable cooler → the same lot settles at its persisted grade with one cash posting.
- **Evidence:** SV.

### F8 (Medium) — Zoned flower cuts settle no nutrient export

- **Where:** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` harvest (`settlement = zone.cropStand === undefined || isFlowerCropId(cropId) ? undefined : settleZonedHarvest(...)`, `:1062-1076`); `settleCropNutrientsAtHarvest` is called only inside `settleZonedHarvest` (`:633-639`) and applied at `:1149-1188`; whole-field export at `src/farmbench/engine/crop-completion.ts:1572-1578`.
- **Consequence:** four zoned cuts do not debit N/P/K per bunch, so the 130 lb N/ac reference is never reconciled on the default path; the soil stays richer than under whole-field cutting, and repeated cuts carry no nutrient cost.
- **Fix:** after `harvestZone`, for flower crops call `settleCropNutrientsAtHarvest({soil: zoneSoil, cropId, soilUptakeKgHa: stand.soilNutrientUptakeKgHa ?? ZERO_NUTRIENT_UPTAKE, harvestedYieldPerAcre: lot.quantity / zoneAcres, yieldUnit: FLOWER_SALE_UNIT})` and write the returned soil into `zoneSoils[zoneId]` exactly like `settlementSoil`.
- **Negative regression:** record zone soil N/P/K, take one zoned cut → assert each pool is lower by the per-bunch removal (`nutrient-demand.ts#NUTRIENT_REMOVALS` flower rows). (Current: unchanged.)
- **Positive regression:** one cut then a fertilize pass restores the pool; the second cut debits again without overdrawing below zero (`settleCropNutrientsAtHarvest` caps at the available pool, `:369-382`).
- **Evidence:** SV.

### F9 (Medium) — Zoned flower harvest prices zero delayed days

- **Where:** `src/farmbench/engine/crop-zone-commit.ts` flower overlay (`daysDelayed: 0`, `:1034-1046`) versus whole-field `harvestDelayDays(stand, completedClock)` (`src/farmbench/engine/crop-completion.ts:1446-1457`); penalty in `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` (`delayedDays × 4`, `:74`).
- **Consequence:** on the default zoned path a stand left past maturity inside a cut window keeps full grade; only the whole-field path prices delay. `zoneHarvestYieldPerAcre` also applies a default 0.97 harvest efficiency even though hand-cut flowers have no combine.
- **Fix:** pass `daysDelayed: harvestDelayDays(stand, completedClock)` (or a zone equivalent derived from the zone stand's quality history) into the zone `harvestQualityOverlay`, and pass a flower-appropriate `harvestEfficiency` (1) to `harvestZone`.
- **Negative regression:** cut 10 days after the stand crosses 0.95 × gddTarget inside the window → assert grade is four points per day lower than an on-time cut. (Current: identical grade.)
- **Positive regression:** cut on time → full grade; no penalty when no maturity record exists.
- **Evidence:** SV.

### F10 (Medium) — No cut-window deadline is observable

- **Where:** `src/farmbench/engine/observe-views.ts` flower block (`:3395-3412`); `src/farmbench/tools/registry/observability.ts` (`:723-739`); no corresponding alert in `src/farmbench/engine/observe-alerts.ts`.
- **Consequence:** the agent sees `cutsThisYear`, `expectedCutsPerYear` and `gddToNextCut` but not the window dates, the current window index or the days remaining. A window can close with cuts remaining and no warning, which is exactly the irreversible deadline for this crop.
- **Fix:** publish `windows`, `currentWindow`, `daysRemainingInWindow` and `nextWindowStartDay` beside the cut counter, and add an alert (bounded to the last few days of an open window) naming the field/zone, cuts remaining, deadline and `enablingTool: harvest_field`.
- **Negative regression:** day before a window end with cuts remaining → assert the alert exists with id, deadline and enabling tool. Positive: take the cut → alert clears.
- **Evidence:** SV.

### F11 (Medium) — The `hold_flowers` hint routes to a tool that refuses flowers

- **Where:** `src/farmbench/engine/enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES` (`:5`); `src/farmbench/tools/registry/storage.ts#holdFlowers` (`:1758`) versus `hold_produce` (`:3126-3149`); message `src/farmbench/engine/observe-alerts.ts:2675`; raw hints `observability.ts:358-366` and `observe-views-slices.ts:272-275`.
- **Consequence:** an agent following `hold_flowers` reaches `hold_produce`, which returns `NON_PRODUCE_CROP` for every cut-flower lot because its handling class is `ornamental` (`grain-handling.json:292-294`). The cooler alert explicitly says "hold flowers with hold_produce". The real action is `manage_storage action=hold_flowers`.
- **Fix:** map the hint to `manage_storage` (with the `hold_flowers` action) or teach `hold_produce` the ornamental holding path; update the alert text and the raw `enablingTool` fields to the registered route.
- **Negative regression:** `hold_produce lotId=<cut_flowers lot>` → `NON_PRODUCE_CROP` (pin the current refusal). Positive: following the published hint (`manage_storage action=hold_flowers`) stamps the cooler and succeeds.
- **Evidence:** SV.

### F12 (Medium) — Unheld flower lots are hidden from the storage status slice

- **Where:** `src/farmbench/engine/observe-views-slices.ts` `storedLots` filter (`:169-173`).
- **Consequence:** a flower lot with a `flowerQuality` snapshot but no `storageStructureId` is excluded from `get_storage_status`, even though the Night pass is decaying and shrinking it at no-cooler rates. The operator sees nothing while the loss accrues; `get_inventory` still lists it.
- **Fix:** include lots carrying `storageQuality.flowerQuality` in the storage slice (or add a dedicated flower-holding slice) and label them `holdingSource: 'no_cooler'` with shelf-life remaining and the `hold_flowers`/`sell_direct` enabling actions.
- **Negative regression:** harvest without holding, advance a Night → assert the lot appears with declining vase life. Positive: held lot shows the cooler basis unchanged.
- **Evidence:** SV.

### F13 (Low) — Annual cut-flower stands survive the year boundary, renew the cut counter and re-mark a full season in NAV

- **Where:** `src/farmbench/engine/phenology.ts#flowerCutCycleForYear` (`:381-393`); `src/farmbench/engine/crop-completion.ts#advanceFieldCrop` day-365 normalisation (`:1880-1895`); `src/farmbench/engine/agronomy.ts` annual stand expiry absent (`expiredPerennial` only, `:1413-1418`); `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` (`:61-66`); `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` (`cut_flowers: 2`, `:76`).
- **Consequence:** `stand_life_years: 1` is not enforced for annual stands. A stand that survives winter (mild `realism_v1` climate, frost above 2 °C) can take four more cuts in year 2 from one planting, and at the day-365 Night the counter resets so the final NAV values a full new season at the scored mark. `lat.md/flowers.md` documents the renewal as intended, but the audit prompt expects no counter reset; the two expectations conflict and the stand-life bound is missing either way.
- **Fix:** enforce the annual stand life at the crop-year boundary (clear the stand after one season, as the perennial expiry does), or if renewal is intended, gate it on `standLifeYears` and stop `growingCropValueCents` from counting cuts beyond the stand's life; document the chosen rule.
- **Negative regression:** survive to day 365 with cuts remaining → assert the year-2 cut counter is 0 only if a new stand was planted, and the day-365 NAV equals the remaining-season value (not 4 × per-cut). Positive: replant in year 2 → a fresh four-cut plan.
- **Evidence:** SV, CA.

### F14 (Low) — Provisional frost hardiness is never disclosed

- **Where:** `src/farmbench/engine/water-rights.ts#frostHardinessIsProvisional` (`:1268-1270`) and `FROST_HARDINESS_PROVISIONAL_CROP_IDS` (`:1280-1288`, contains `cut_flowers`); no caller anywhere in `src/farmbench`.
- **Consequence:** the 2 °C threshold is used as if calibrated; no observation or alert tells the agent it is an `estimate/low` value.
- **Fix:** call `frostHardinessIsProvisional` when building the frost risk alert/field status for a crop and add a `provisionalHardiness: true` flag with the basis string.
- **Negative regression:** frost alert on `cut_flowers` → assert the provisional flag and basis are present. Positive: a calibrated crop carries no flag.
- **Evidence:** SV, CA.

### F15 (Low) — Dead flower mappings/helpers

- **Where:** `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` (`cut_flowers: 'flower_cutter'`, `:265`) with no work order ever created with operation `cut_flowers`; `src/farmbench/engine/flower-enterprise.ts#flowerDemandRolloverSnapshot` (`:765-790`) with no production caller.
- **Consequence:** the flower-cutter specialty is never required by a cut (cuts book operation `harvest` → `machine_operator`), and the rollover snapshot pins nothing live. Neither is a money or state defect, but both are drift between documented intent and live callers.
- **Fix:** either create the `cut_flowers` operation for flower harvest (and route the hand crew through it) or delete the specialty row; wire `flowerDemandRolloverSnapshot` into a day-365 assertion or delete it.
- **Negative regression:** assert no code path creates a `cut_flowers` work order and no caller of the snapshot exists (documents the drift). Positive: after wiring, a flower cut binds the `flower_cutter` specialty and the day-365 snapshot is asserted equal across replay.
- **Evidence:** SV.

## Summary

| Severity | Count | Ids |
|---|---:|---|
| Critical | 1 | F1 |
| High | 7 | F2, F3, F4, F5, F6, F7, F16 |
| Medium | 5 | F8, F9, F10, F11, F12 |
| Low | 3 | F13, F14, F15 |

All findings are source-derived. None is runtime-probed. The prior audit's three findings remain open; its F3 conclusion that no fix was required is superseded by F11.
