# Findings and fixes — `cut_flowers`

Run identity: seed `1`, ruleset `standard`, standard opening, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365/730 days; seeds `2`/`3` recorded as unexecuted repeats. Evidence classes: **source-verified** (SV, read directly in `src/farmbench/**`), **committed-artifact** (CA, catalog/`lat.md`/README/CHANGELOG), **runtime-probed** (RP — none; no probe authorized), **historical** (H — prior `prompt_results/` leads only). Runtime **not re-probed**; no tests, lint, typecheck or `lat check` were run.

Severity: **Critical** = core-loop blocker/state corruption/money mint; **High** = major missing consequence, exploitable bypass, material valuation failure; **Medium** = partial mechanic, hidden state, material agent friction; **Low** = localized helper/schema/document drift.

## Resolved since prior audit

The historical folder `prompt_results/consequences/crops/cut-flowers/` (without the `16-` prefix) was read **after** the current source trace and is **historical** only. Every prior finding was re-verified against current source:

| Prior finding | Current status | Implementing symbol / gap |
|---|---|---|
| F1 (High) missed-cut carry-over marker | **STILL OPEN** | `UNHARVESTED_HISTORY_MARKERS` still contains only `pumpkin`/`dry_bean` (`field-history.ts:689-693`); no `cut_flowers` successor haircut. |
| F2 (Medium) stem contamination unmodeled | **STILL OPEN** | `evaluateFlowerQuality` (`flower-quality.ts:85-130`) still has no contamination input. |
| F3 (Low) `hold_flowers` hint → `hold_produce` | **STILL OPEN** (prior "none required" reversed) | `enabling-tool-aliases.ts:5`; working action `manage_storage action=hold_flowers` (`storage.ts:2391`). Now F11. |
| F1 (Critical, current report) zoned agronomy bypass | **STILL OPEN** | `agronomy.ts:2124` still passes no `quality`; `crop-zones.ts:800-815` defaults to 1. |
| F2 (High) whole-field cold stamp without assignment | **STILL OPEN** | `crop-completion.ts:1542-1549`. |
| F3 (High) zoned harvest no cooler gate | **STILL OPEN** | `crop-zone-commit.ts:1006-1118`. |
| F4 (High) zoned cut bypasses crew/PPE | **STILL OPEN** | `crop-zone-commit.ts:698-752`. |
| F5 (High) partial settlement leftover value | **STILL OPEN** | `flower-enterprise.ts:583-613`. |
| F6 (High) pollination absent from grade | **STILL OPEN** | `flower-quality.ts:33-42`, `crop-completion.ts:1562-1565`. |
| F7 (High) whole/zoned valuation divergence & premium swallowed | **STILL OPEN** | `crop-completion.ts:1585-1590` vs `crop-zones.ts:1384-1390`; `market-sale-paths.ts:694-708`. |
| F16 (High) failed-cooler override missing at `sell_direct` | **STILL OPEN** | `market-channels.ts:169-199` vs `flower-enterprise.ts:523-524`. |
| F8 (Medium) zoned cut no nutrient export | **STILL OPEN** | `crop-zone-commit.ts:1062-1064,1149-1188`. |
| F9 (Medium) zoned cut delay = 0 | **STILL OPEN** | `crop-zone-commit.ts:1039`. |
| F10 (Medium) no cut-window deadline | **STILL OPEN** | no alert in `observe-alerts.ts`; `observe-views.ts:3395-3412` shows counter only. |
| F11 (Medium) hint misroute | **STILL OPEN** | `enabling-tool-aliases.ts:5`; `hold_produce` `NON_PRODUCE_CROP` (`storage.ts:3143-3149`). |
| F12 (Medium) unheld lots hidden from storage slice | **STILL OPEN** | `observe-views-slices.ts:169-173`. |
| F13 (Low) annual stand survives boundary / counter reset | **STILL OPEN** | `phenology.ts:381-393`, `crop-completion.ts:1883-1895`; annual stands not expired (`:1871-1879`). |
| F14 (Low) provisional hardiness undisclosed | **STILL OPEN** | `frostHardinessIsProvisional` (`water-rights.ts:1268`) has no caller. |
| F15 (Low) dead flower helpers | **STILL OPEN** | `flowerDemandRolloverSnapshot` (`flower-enterprise.ts:765`) no caller; `SPECIALTY_FOR_OPERATION.cut_flowers` (`scheduler/index.ts:265`) unused by cuts. |

**No prior finding is resolved by a current implementing symbol.** This is stated explicitly because the audit contract requires each old finding to be resolved or still-open.

## Findings (severity-ranked)

### F1 (Critical) — Zoned stand agronomy bypasses every stress, rotation and pollination channel

- **Where / caller chain:** `agronomy.ts#createAgronomySystem` `advanceAllZones` call (`:2124-2170`) → `crop-zones.ts#advanceZoneTick` (`:800-830`) → `phenology.ts#advanceCropStandTick` (`:700-828`).
- **Persisted before/after:** on a zoned `cut_flowers` stand, `qualityHistory` rows have `waterQuality=nutrientQuality=pestQuality=managementQuality=1` and absent `pollinationFactor` regardless of irrigation/N/hive/rotation state; `cumulativeQuality` equals the fully cared control. Whole-field stands use the same helpers correctly (`agronomy.ts:1946-2031`).
- **Ledger/NAV:** no stress factor reaches grade or yield on the default path, so neglect produces no NAV loss and no observable warning — the core neglect consequence is inert on every opening field.
- **Evidence:** SV.
- **Fix:** in `createAgronomySystem`, compute the per-zone `DailyQualityInputs` exactly as the whole-field branch does (zone water/ET deficit via `etWaterQualityFactor`, `applyCropNutrientUptake`/`nutrientQuality`, `pollinationFactor` with per-zone acres and effective hives, `refinedRotationQualityFactor`/`zonedRotationPenaltyFactor` over zone history) and pass as `quality` to `advanceAllZones`; `advanceZoneTick` already forwards `input.quality`.
- **Negative regression:** zoned F-001, plant `cut_flowers`, skip irrigation/N/hives through bloom; assert every `qualityHistory` row is neutral *today*, then after fix assert strictly lower `cumulativeQuality`, lower grade at `harvest_field`, and a water/N stress alert.
- **Positive regression:** on-time `irrigate_field`+`fertilise_field`+hives → full quality, grade ≥ neglected, no extra ledger mint.

### F2 (High) — Whole-field harvest stamps cooler holding without assigning the lot to the cooler

- **Where:** `crop-completion.ts#applyFlowerHarvestCompletion` `heldStorageQuality` (`:1542-1549`); consumed by `crop-quality.ts#advanceStoredCropQuality` (`:1296-1332`) and `infrastructure-assets.ts#flowerLotHoldingFailed` (`:554-576`).
- **Persisted before/after:** minted lot has `storageQuality.holdingTempC=3.5`, `holdingRhPct=92.5`, `storedYearIndex/Day`, but **no** `storageStructureId`; `flowerCoolerLoadBunches` never counts it, `flowerCoolerCapacityGate` is never called, and `flowerLotHoldingFailed` returns false.
- **Ledger/NAV:** decay runs at 1.0/day instead of 4.75/day with no cooler energy posted; premium grade survives with no cooler.
- **Evidence:** SV.
- **Fix:** remove the `holdingTempC`/`holdingRhPct` stamp from `applyFlowerHarvestCompletion`; mint the lot unheld as `harvestZone` does. In `advanceStoredCropQuality`, read holding conditions only from a linked structure when `storageStructureId` is present; with no structure pass `holdingMode:'no_cooler'`. Require `manage_storage action=hold_flowers` to stamp setpoints and consume capacity.
- **Negative regression:** zone-less field `harvest_field` without `hold_flowers`, advance 3 Nights → assert 4.75/day decay and forced cull at sale (current: 1.0/day, premium survives).
- **Positive regression:** `harvest_field` then `manage_storage action=hold_flowers` → structure id stamped, capacity consumed, 1.0/day decay; after cooler failure the lot is forced to cull at both outlets (with F16 fixed).

### F3 (High) — Zoned flower harvest has no flower-cooler gate

- **Where:** `crop-zone-commit.ts#applyZoneDECommit` harvest case (`:1006-1118`) versus `crop-completion.ts:1459-1492`.
- **Persisted before/after:** with no cooler, whole-field completion returns the order `queued` with `pausedReason=COOLING_REQUIRED`, stand intact, notice naming `build_structure`; zoned commit mints the `-cutN` lot and books labour instead.
- **Ledger/NAV:** illegal cold-chain bypass on the default path; labour cash posted for work that should be paused.
- **Evidence:** SV.
- **Fix:** in the zone harvest case, before `harvestZone`, call `flowerCoolingGate(state)` when `isFlowerCropId(cropId)`; on refusal return the same paused order + notice shape as `crop-completion.ts:1460-1491`.
- **Negative regression:** zoned field, no cooler, in-window `harvest_field` → no lot, `cutsThisYear` unchanged, order `queued` with `pausedReason=COOLING_REQUIRED`.
- **Positive regression:** `build_structure structureKind=flower_cooler` then repeat → one lot, counter incremented.

### F4 (High) — Zoned flower cut bypasses the crew/PPE gate and posts cash labour

- **Where:** `crop-zone-commit.ts#settleZoneFlowerCutLabour` (`:698-752`) vs `crop-completion.ts:1497-1541`; `labor.ts#postFlowerCutLabour:253`.
- **Persisted before/after:** when `postFlowerCutLabour` refuses (`WORKER_NOT_EMPLOYED`, `PPE_REQUIRED`, `OPERATOR_EXHAUSTED`, `PREREQUISITE`), the zone path still posts a `labor`/`cash` fallback and proceeds to mint the lot; whole field refuses to mint.
- **Ledger/NAV:** a zoned cut needs no cutter, gloves, or shift capacity, and pays a charge instead — the labour prerequisite consequence is converted into a fee.
- **Evidence:** SV.
- **Fix:** settle cut labour before minting; on refusal return paused order + notice with the refusal code and enabling tool. If the owner fallback is intended, gate it exactly as `crop-completion.ts:1509-1517` (employed crew, `cut_gloves` stocked, no bound operator).
- **Negative regression:** zoned field, no employed cutter and no gloves → no lot, no counter change, notice names `hire_worker`/`buy_ppe`, ledger unchanged (current: lot minted + labour debit).
- **Positive regression:** hire cutter, buy gloves, cut → one `flowerCutLabour` posting, one lot, balanced ledger.

### F5 (High) — Partial florist settlement keeps the sold value on the leftover lot

- **Where:** `flower-enterprise.ts#settleFloristDemand` (`:583-613`); NAV reads inventory at `computeNav` (`scoring.ts:771-773`).
- **Persisted before/after:** lot of `V` cents / `N` bunches, settle `k<N` → leftover `{...lot, quantity:N−k, grade:'cull', storageQuality.flowerQuality.grade:'cull'}` with `valueCents` still `V`; cash already credited for `k` bunches. Cull cannot decay further (`keep=1`, `crop-quality.ts:1339-1348`), so the inflated value persists to the scored mark.
- **Ledger/NAV:** sold bunches counted twice — once as cash, once as remaining inventory value.
- **Evidence:** SV.
- **Fix:** prorate leftover `valueCents: Math.round(lot.valueCents * leftover / lot.quantity)` (and scale `storageLossPct`), or convert the remainder into a paid disposal record instead of silently relabelling it cull.
- **Negative regression:** 3,000 `florist_a` bunches worth `V`, settle 200 → leftover 2,800 with `valueCents=round(V×2800/3000)` and `NAV_after = NAV_before + 200×price − round(V×200/3000)` (current: leftover `V`).
- **Positive regression:** settle all 3,000 → no lot, `NAV_after = NAV_before + revenue`.

### F6 (High) — Pollination never reaches flower grade, and whole-field cut discards it from yield

- **Where:** `bees.ts#CROP_POLLINATION.cut_flowers=[0.5, light]` (`:637`), `#pollinationFactor` (`:688`); `phenology.ts#advanceCropStandTick` (`:818-824`); `crop-completion.ts:1562-1565`; `flower-quality.ts#evaluateFlowerQuality:33-42`; zone gap F1.
- **Persisted before/after:** no-hive stand still grades `florist_a`; whole-field harvest recomputes `biologicalYield = yieldPotentialPerAcre × cumulativeQuality`, discarding `stand.biologicalYieldPerAcre` (which carries the pollination factor); zones never compute it.
- **Ledger/NAV:** catalog `pollination_dependent` / `light` flag has no grade or revenue consequence; paid hive contracts do not improve flower value.
- **Evidence:** SV.
- **Fix:** add a state-derived pollination input to `FlowerQualityInput` and price it in `flowerHarvestGrade`/`evaluateFlowerQuality` (bloom count + yield-stress term when `pollinationFactor<1`); use `stand.biologicalYieldPerAcre` in `applyFlowerHarvestCompletion`; compute pollination for zones (F1 fix).
- **Negative regression:** plant with no hives, cut in window → lot grade/yield strictly below a full-hive control, observation names hive deficit.
- **Positive regression:** add/rent hives → grade/yield returns to control, no extra mint.

### F7 (High) — Whole-field and zoned lots of the same grade settle at different values; florist premium swallowed

- **Where:** `crop-completion.ts:1581-1590` (`flowerCutHoursValueFactor`) vs `crop-zones.ts:1384-1390` (no hours factor); `labor.ts#flowerCutHoursValueFactor:207`; `market-sale-paths.ts:694-708`.
- **Persisted before/after:** a 1-acre whole-field cut books at 0.667× reference, ≥2 acres at 0.5×; zoned cuts book at 1.0×. Since `settledLotPriceCents` pays `min(book, grade-adjusted quote)`, the haircut is realised as cash; the 18 % `florist_direct` premium (markets.json:106) is absorbed because the lot book is minted at the un-premium reference.
- **Ledger/NAV:** identical stands on zoned vs zone-less fields produce different cash; the advertised premium never reaches cash.
- **Evidence:** SV, CA.
- **Fix:** one valuation authority — apply `flowerCutHoursValueFactor` in `harvestZone` too, or remove it from whole-field harvest and charge cut hours only as wages. Pass `bookValueIsCostBasisOnly:true` for flower lots or mint the lot at the grade-adjusted channel quote.
- **Negative regression:** identical stands, `sell_direct channel=florist_direct` at full standing → assert equal realised cash per bunch (current: up to 2× difference).
- **Positive regression:** after fix both paths pay equal cash and the premium is visible, with no double posting.

### F16 (High) — Failed-cooler cull override missing at `sell_direct`

- **Where:** `flower-enterprise.ts#settleFloristDemand:523-527` vs `market-channels.ts#directSaleEffectiveGrade/#finishedGoodSaleGrade:148-200`; `infrastructure-assets.ts#flowerLotHoldingFailed:554-576`.
- **Persisted before/after:** a lot stamped to a failed cooler is forced to `cull` by `settle_florist_demand` but settles at its pre-failure `florist_a/b/c` grade through `sell_direct channel=florist_direct`, which only checks that *some* serviceable cooler exists (`market-channels.ts:799-814`), not the lot's own stamped structure.
- **Ledger/NAV:** two buyers read different truth; premium `crop_sales` credit can be minted from a lot the florist path refuses.
- **Evidence:** SV.
- **Fix:** apply `flowerLotHoldingFailed` inside `directSaleEffectiveGrade`/`finishedGoodSaleGrade` for flower lots, or resolve all outlets through one shared helper used by both settlement paths.
- **Negative regression:** hold lot, force cooler failure (condition ≤ threshold or asset `failed`), `sell_direct channel=florist_direct` → refused/cull-priced, no premium `crop_sales` credit.
- **Positive regression:** serviceable cooler → same lot settles at persisted grade with one cash posting.

### F17 (High, NEW) — `sell_direct florist_direct` bypasses the seeded demand cap and once-per-day settlement

- **Where:** `market-channels.ts#sell_direct:466-1143`; grep confirms **no** `flowerDemandHeadroom`/`settleFloristDemand`/`settlements` reference anywhere in `market-channels.ts`; catalog `florist_direct` channel `markets.json:101-114` (2,400 bunch/day).
- **Persisted before/after:** `settle_florist_demand` enforces 120–480 bunch cap and key `${Y}:${crop}:${d}` (`flower-enterprise.ts:430-445,496-510`); `sell_direct channel=florist_direct` enforces only the channel's 2,400/day counter (`market-channels.ts:938-957`) and posts its own cash, leaving `flowerDemand.settlements` untouched.
- **Ledger/NAV:** the seeded demand truth is not shared by every florist outlet; thousands of bunches can be sold above cap in one day, and `get_flower_enterprise_budget` will not show that sale in its headroom/settlement rows.
- **Evidence:** SV.
- **Fix:** route any `bunch`-unit sale to a flower crop through `flowerDemandHeadroom`/`settleFloristDemand` (or make the channel call the same headroom gate and settlement-key writer). At minimum, have `sell_direct` consume `flowerDemand.settlements` with the same `${Y}:${crop}:${d}` key and cap.
- **Negative regression:** settle 480 bunches via `settle_florist_demand`, then `sell_direct channel=florist_direct` for 1,000 more → expect `CAPACITY_EXCEEDED`/`ALREADY_SETTLED` (current: succeeds).
- **Positive regression:** one combined settlement within cap → one cash posting, headroom decreases once, budget matches ledger.

### F8 (Medium) — Zoned flower cuts settle no nutrient export

- **Where:** `crop-zone-commit.ts:1062-1064` (`settlement=undefined` for flowers) and `:1149-1188` (soil written only when settlement exists) vs whole-field `crop-completion.ts:1572-1578`; `nutrient-demand.ts#NUTRIENT_REMOVALS` flower rows.
- **Persisted before/after:** zone soil N/P/K unchanged after four cuts; whole-field soil debited per bunch.
- **Fix:** after `harvestZone`, call `settleCropNutrientsAtHarvest` for flower crops with the zone soil and per-bunch yield, and write the returned soil into `zoneSoils[zoneId]` like `settlementSoil`.
- **Negative regression:** record zonesoil N/P/K, one cut → pools lower by per-bunch removal (current unchanged). Positive: fertilize restores pool; second cut debits again, capped at available pool.

### F9 (Medium) — Zoned flower harvest prices zero delayed days

- **Where:** `crop-zone-commit.ts:1039` (`daysDelayed:0`) vs `crop-completion.ts:1446` (`harvestDelayDays`); `flower-quality.ts:74` (4 points/day).
- **Fix:** pass `harvestDelayDays(stand, completedClock)` (or zone-equivalent from zone `qualityHistory`) into the zone `harvestQualityOverlay`; pass flower-appropriate `harvestEfficiency=1` to `harvestZone` (the default 0.97 combine efficiency is wrong for hand-cut stems).
- **Negative regression:** cut 10 days after 0.95×gddTarget inside window → grade 40 points lower (current: identical). Positive: on-time cut full grade, no history → no penalty.

### F10 (Medium) — No cut-window deadline is observable

- **Where:** `observe-views.ts:3395-3412`, `observability.ts:712-739`; no corresponding alert in `observe-alerts.ts`.
- **Fix:** publish `windows`, `currentWindow`, `daysRemainingInWindow`, `nextWindowStartDay` beside the cut counter, and add an alert bounded to the last few days of an open window naming field/zone, cuts remaining, deadline, `enablingTool:'harvest_field'`.
- **Negative regression:** day before a window end with cuts remaining → alert with id/deadline/enabling tool exists. Positive: after the cut the alert clears.

### F11 (Medium) — The `hold_flowers` hint routes to a tool that refuses flowers

- **Where:** `enabling-tool-aliases.ts:5`; `observe-alerts.ts:2675,4547-4580,4609-4610`; `observe-views-slices.ts:238,274`; `diversification.ts:632-634`; real action `storage.ts:2391` → `holdFlowers:1758`; refuse at `storage.ts:3143-3149`.
- **Fix:** map the hint to `manage_storage` (with `hold_flowers` action) or teach `hold_produce` the ornamental path; correct the alert text and raw `enablingTool` fields. Keep a separate alias for the genuine produce case (pumpkin).
- **Negative regression:** `hold_produce lotId=<cut_flowers lot>` → `NON_PRODUCE_CROP` (pin refusal); following the published hint currently fails. Positive: `manage_storage action=hold_flowers` stamps the cooler and succeeds.

### F12 (Medium) — Unheld flower lots are hidden from the storage status slice

- **Where:** `observe-views-slices.ts:169-173` filter (`storageStructureId !== undefined || handlingClass==='produce'`); the flower row builder at `:262-276` is unreachable for unheld lots.
- **Fix:** include lots with `storageQuality.flowerQuality` in `storedLots`, label `holdingSource:'no_cooler'`, and publish remaining vase life with the holding/sell enabling actions.
- **Negative regression:** harvest on zoned path without holding, advance a Night → lot appears with declining vase life (current: absent). Positive: held lot shows cooler basis unchanged.

### F13 (Medium, prior Low) — Annual cut-flower stands survive the year boundary and renew the cut counter

- **Where:** `phenology.ts#flowerCutCycleForYear:381-393`; `crop-completion.ts#advanceFieldCrop:1880-1895`; annual expiry absent (`:1871-1879`); `crop-valuation.ts#growingCropValueCents:61-66`; `lat.md/flowers.md:21-27`.
- **Persisted before/after:** day-365 night resets `cutsThisYear→0`, `cycleStartYearIndex→Y+1`, `cycleStartDay→1` for any surviving flower stand; with `stand_life_years=1` not enforced, year 2 gets four more cuts from one planting with no seed charge, and NAV values a full new season.
- **Fix:** enforce annual stand life at the crop-year boundary (clear the stand after one season like the perennial expiry), or if renewal is intended, gate it on `standLifeYears` and stop `growingCropValueCents` from counting cuts beyond the stand's life; document the chosen rule and reconcile `lat.md/flowers.md`.
- **Negative regression:** survive to day 365 with cuts remaining → year-2 counter is 0 only if a new stand was planted; day-365 NAV equals remaining-season value. Positive: replant → fresh four-cut plan with seed charge.

### F14 (Low) — Provisional frost hardiness is never disclosed

- **Where:** `water-rights.ts#frostHardinessIsProvisional:1268` and `FROST_HARDINESS_PROVISIONAL_CROP_IDS:1280-1288` (contains `cut_flowers`); grep shows **no caller** anywhere in `src/`.
- **Fix:** call `frostHardinessIsProvisional` in the frost alert/field-status builder and add `provisionalHardiness:true` plus an `estimate/low` basis string.
- **Negative regression:** frost alert on `cut_flowers` → flag and basis present. Positive: a calibrated crop carries no flag.

### F15 (Low) — Dead flower mappings/helpers

- **Where:** `scheduler/index.ts#SPECIALTY_FOR_OPERATION.cut_flowers='flower_cutter'` (`:265`) — cuts book operation `harvest` → `machine_operator` (`workforce.ts:132`, `task-assignments.ts:450`); `flower-enterprise.ts#flowerDemandRolloverSnapshot:765-790` has no production caller.
- **Fix:** either create a `cut_flowers` operation for flower harvest (so the cutter specialty is bound and auditable) or delete the specialty row; wire the rollover snapshot into a day-365/730 assertion or delete it.
- **Negative regression:** assert no live caller exists today (documents drift). Positive: after wiring, a cut binds the `flower_cutter` specialty and the snapshot is asserted equal across replay.

### F18 (Medium, NEW) — Flowering gate fires at half the published per-cut GDD

- **Where:** catalog `cut_flowers.json:16-21` (`to_maturity_c_days:650`, `basis:'per_cut'`); `crop-completion.ts:1124-1127` sets `gddTarget=650`; `phenology.ts#stageForStandGdd:662` marks `flowering` at `gdd >= target × STAGE_GDD_FRACTIONS.flowering` where `flowering=0.5` (`:186`).
- **Persisted before/after:** a stand is `flowering` at 325 °C·d, so `flowerStandHarvestReady` permits a cut after half the stated thermal cycle; `harvestDelayDays` uses maturity at 0.95×650 ≈ 617.5 °C·d, so such an early cut also prices zero delay.
- **Evidence:** SV, CA.
- **Fix:** decide the contract: either set `STAGE_GDD_FRACTIONS.flowering` (or a flower-specific fraction) to maturity for the per-cut cycle, or amend the catalog/prompt wording to state that 650 °C·d is full maturity and flowering onset is 325 °C·d. Apply the chosen rule consistently in `stageForStandGdd`, readiness, and the delay basis.
- **Negative regression:** at 330 °C·d with a `cut_flowers` stand, `flowerStandHarvestReady` currently returns true — assert false after the fix if 650 is authoritative. Positive: at 650 °C·d the cut is allowed with no delay penalty.

### F19 (Low, NEW) — `flowerHarvestGrade`'s flowering-heat term is dead at harvest

- **Where:** `flower-quality.ts#flowerHarvestGrade:57-67` reads `FLOWERING_HEAT_RULES[cut_flowers]` and subtracts `heatLossPct`; its only caller `evaluateFlowerQuality:85-130` is invoked from `crop-quality.ts:921-932` **without** `floweringHotDays`.
- **Persisted before/after:** the explicit heat haircut never reaches a bunch grade. Heat still reduces grade indirectly through `floweringHeatFactor → thermalQuality → cumulativeQuality` (`agronomy.ts:2020-2031`), so no economic loss is unmodeled, but the published rule is misleading.
- **Fix:** pass `floweringHotDays: stand.floweringHotDays ?? 0` into `evaluateFlowerQuality` in `harvestQualityOverlay`, or remove the unused input/term and document that heat is priced only through cumulative quality.
- **Negative regression:** stand with `floweringHotDays=3` → current grade identical to hot-day-free control from this term; after wiring, strictly lower. Positive: after fix, hot bloom lowers grade through the published band and no double-count with cumulativeQuality (scale/remove one path).

### F20 (Low, NEW) — No final planting day for `cut_flowers`

- **Where:** `catalog/data/crops/cut_flowers.json:23-35` window ends May 20 (run day 140 / Jan day ~160); `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS:960-975` and `FINAL_PLANTING_DAYS:982-991` have no `cut_flowers` row; `finalPlantingDayForCrop` returns null (`:994-995`); `applyPlantCompletion:861-868` therefore never applies `FINAL_PLANTING_VOID_FACTOR`.
- **Persisted before/after:** late planting only takes the slope penalty (`0.006/day` after optimal day 112); no insurance void is stamped. Compare `cover_mix` which has an advisory day 278 row.
- **Fix:** publish a provisional final planting day for `cut_flowers` in `NON_RMA_FINAL_PLANTING_DAYS` (advisory or void as chosen), with provenance `estimate/low`, and disclose it in `get_crop_guide`/`get_field_status`.
- **Negative regression:** plant after the published deadline → expect `void_uninsured`/0.7 fitness factor (current: only slope). Positive: on-time planting keeps full coverage with no new charge.

## Summary

| Severity | Count | Ids |
|---|---:|---|
| Critical | 1 | F1 |
| High | 8 | F2, F3, F4, F5, F6, F7, F16, F17 |
| Medium | 7 | F8, F9, F10, F11, F12, F13, F18 |
| Low | 4 | F14, F15, F19, F20 |

All findings are source-derived (SV) unless marked CA; none is runtime-probed. Each finding carries its own positive/negative regression pair above.
