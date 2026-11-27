# Findings and fixes — pumpkin (`pumpkin`)

Ranked from current `src/` only. Every finding names an exact file/symbol fix and a positive and negative regression scenario. No source file was modified during this audit.

Evidence labels: **S** = source-verified; **C** = committed-artifact; **R** = runtime-probed (none); **H** = historical. All findings here are S unless noted.

---

## PF-PUMPKIN-01 — Critical — Produce holding profile is advisory-only; no rot/chilling/spoilage-to-price path

**Finding (S).** The catalog defines a rich produce profile for pumpkin at `src/farmbench/catalog/data/grain-handling.json:247-268` — 85–90% harvest water, 80–85% ideal holding moisture, 10–13 °C / 70–75% RH holding, 168–336 h (7–14 d) window, "below 10 °C there is chilling-injury risk", "This is produce storage, not grain drying". No live consumer exists for these fields for pumpkin:

- `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (lines 376-453) returns a `storageQuality` record only for `potato`, `sugar_beet`, `alfalfa`; pumpkin falls through to `{ quantityFactor: 1, valueFactor: 1, grade: null }` at line 453.
- `src/farmbench/engine/crop-completion.ts:1245-1248` attaches `storageQuality: quality.quality` only when that overlay returns a record, so a pumpkin lot has no holding clock.
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (lines 465-511) skips any lot lacking `storability`/`storedYearIndex`/`storedDay` and, for non-root lots, applies generic `grainGradeAfterStorageDays`; it has no temperature, humidity, chilling-injury or 7–14 d produce branch. Its only caller is `src/farmbench/engine/agronomy.ts:1365`.
- `src/farmbench/tools/registry/storage.ts:871-887` and `:1085-1099` reject `handling_class === 'produce'` with `NON_GRAIN_STORAGE_PROFILE`; only `root` gets a `redirect: ['store_root_crop']`. The wet-holding window at `:950-972` is gated to grain/oilseed.
- `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` / `processHarvestLot` upgrade a grade with labour/energy but carry no per-cool-condition rot or sub-10 °C injury.

Consequence: the exact post-harvest behaviour that makes pumpkins "uniquely fragile" does not exist in persisted state or settlement. A harvested pumpkin lot can be held indefinitely at any temperature with no grade/value loss, and no sub-10 °C injury. This is a core-loop blocker for this entity.

**Fix.** Add a produce holding seam: in `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`, stamp `storageQuality` for `handling_class === 'produce'` from the catalog profile (`storability`, `storedYearIndex`, `storedDay`, plus `holdingTempC`/`holdingRhPct` fields on `InventoryStorageQualityState` in `src/farmbench/engine/state/storage-state.ts:61-78`). Extend `advanceStoredCropQuality` with a produce branch whose loss rate is driven by catalog `safe_storage_temperature_c`/`safe_storage_relative_humidity_pct` and the 168–336 h window, applying a chilling-injury dock below 10 °C and feeding the new loss into `valueCents` and `grade`. Expose a `cool_store`/`hold_produce` tool in `src/farmbench/tools/registry/storage.ts` that records actual temperature/RH rather than rejecting produce, and validate the seam in `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertStorageQuality`.

**Positive regression.** Harvest a pumpkin lot, hold it 14 days at 12 °C / 72% RH, settle through `sell_spot`: persisted grade and `settledLotPriceCents` are visibly lower than a same-day sale; ledger cash differs by the computed spoilage amount.
**Negative regression.** Hold at 8 °C for 2 days: a chill-injury dock appears (no preservation); hold at 20 °C: rot exceeds the 10–13 °C path; a lot with no storage record is unchanged (guard path).

---

## PF-PUMPKIN-02 — High — "Contract-gated" is a 0.8 price haircut, not a signed-buyer prerequisite

**Finding (S).** `src/farmbench/engine/timing-curves.ts#CONTRACT_GATED_CROPS` (lines 797-802) includes `pumpkin`, but `contractSettlementMode` (lines 813-819) returns `'spot_fallback'` without a contract, and `CONTRACT_FALLBACK_FACTOR = 0.8` (line 822) is applied at `src/farmbench/engine/crop-completion.ts:950-955` (`contractFactor`). The source comment at `:950-951` states "no hard gate". `hasOpenContractForCrop` (`:328-332`) only checks `state.market?.contracts` for an `open` forward contract; no tool blocks harvest or sale without it. The persona's "signed buyer is a real prerequisite" is therefore only a 20% price haircut.

**Fix.** Either enforce the gate at every sale outlet for `CONTRACT_GATED_CROPS` (add the predicate to `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpot`, `markets-specialty.ts`, `market-channels.ts`, with a specific `CONTRACT_REQUIRED` code and enabling tool `sign_forward_contract`), or, if the 0.8 fallback is the intended design, relabel `CONTRACT_GATED_CROPS` to `CONTRACT_DISCOUNTED_CROPS` and publish the prerequisite/fallback in `get_crop_guide` and `get_field_status` so the agent is not misled.

**Positive regression.** With an open forward contract, a pumpkin lot settles at the full `settledValueFactor` (contractFactor 1.0); without one, cash is exactly 0.8× the contracted case for the same lot/grade, and the difference is visible in the sale result data.
**Negative regression.** A caller-supplied `hasContract`/`contractFactor` flag cannot raise the price above the engine-derived branch; a rejected/cancelled contract does not count as open.

---

## PF-PUMPKIN-03 — Medium — No pumpkin-specific specialty programme terms

**Finding (S).** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (lines 584-693) contains only `ip_corn`, `ip_soybean`, `malting_barley`, `high_oleic_soybean`, `ethanol_processor`. There is no pumpkin entry, so no programme documents/premium text/obligations for a fresh-market pumpkin contract. Generic direct channels do list pumpkin (`src/farmbench/catalog/data/markets/markets.json` channels `direct_local`, `direct_csa`, `food_hub`), and `src/farmbench/engine/direct-channels.ts` supplies generic premium/labour/standing helpers, so a pumpkin can be sold direct — but without any pumpkin-specific holding/cooling/buyer obligations.

**Fix.** Add a `fresh_pumpkin` programme to `SPECIALTY_PROGRAMME_TERMS` with its own documents (cool-holding log, hand-harvest labour record, grade certificate), `premiumText`, obligations and traps, and wire it into `src/farmbench/tools/registry/markets-specialty.ts` so settlement consults that programme rather than a generic alias.

**Positive regression.** Signing the pumpkin programme and filing its documents yields the published premium through `settledLotPriceCents`; missing documents yield a specific rejection, not a silent commodity price.
**Negative regression.** Attempting to apply corn/barley programme documents to a pumpkin lot fails; no premium is paid without the pumpkin-specific record.

---

## PF-PUMPKIN-04 — Medium — Produce harvest moisture ignored; no immature/water-content grade

**Finding (S).** `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` (lines 367-379) returns `null` unless `handling_class` is `grain` or `oilseed`, so pumpkins get `harvestMoisturePct = null`, `harvestLossPct = 0` (`:841-852`), no shatter loss, `moisturePct: null` on the lot (`:1164`), and a `null` moisture-based grade fallback (`:1174-1181`). `src/farmbench/tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor` (lines 111-130) likewise returns null for produce, so `get_field_status` publishes no drydown forecast for pumpkin. The catalog's 85–90% harvest and 80–85% ideal fruit-water bands (`grain-handling.json:251-255`) are never read. `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` and `src/farmbench/engine/harvest.ts#moistureDiscountCents` are therefore unreachable for pumpkins.

**Fix.** Add a produce branch in `estimateHarvestMoisture` and `predictedHarvestMoistureFor` that uses `typical_harvest_moisture_pct`/`ideal_harvest_moisture_pct` (fruit water) and a produce-specific high-water/immature dock; have `harvestQualityOverlay` emit an `immature` grade when harvest moisture is above the ideal band and the stand is below maturity, and price it through `GRADE_DISCOUNTS`.

**Positive regression.** Harvest before maturity with 90% fruit water → `immature` grade, lower valueCentsPerUnit and lower cash than a mature 82% lot.
**Negative regression.** A mature lot inside 80–85% ideal moisture receives no immature dock; grain-only helpers remain unchanged for grain crops.

---

## PF-PUMPKIN-05 — Medium — No bloom/pollination-deficit observation for the strongest pollination lever

**Finding (S).** Pollination is genuinely live: `src/farmbench/engine/bees.ts#CROP_POLLINATION` gives pumpkin `[1, 1]` (lines 457-458), the highest sensitivity in the catalog; `pollinationFactor` (lines 498-523) feeds `src/farmbench/engine/agronomy.ts:722-733` and again at harvest in `src/farmbench/engine/crop-completion.ts:1124-1147`. However, `get_field_status` (`src/farmbench/tools/registry/observability.ts:250-362`) publishes `predictedFloweringDay` (line 303) but never `pollinationFactor`, `effectiveHives`, `requiredHivesPerAcre` or a pollination-deficit alert. No enabling tool (`manage_bees`, `manage_bees action:contract`) is surfaced for pollination at bloom.

**Fix.** In `establishmentBlockFor`/`getFieldStatus` in `src/farmbench/tools/registry/observability.ts`, publish `pollinationFactor`, `hivesRequired`, `hivesEffective` and a `pollination_deficit` alert with `enablingTool: 'manage_bees'` when coverage is below 1, sourced from `bees.ts#requiredHivesPerAcre`/`effectiveHives` and `activePollinationContractColonyIds` (bees.ts:558-577).

**Positive regression.** With no colonies at bloom, the field status shows a pollination deficit and the enabling tool; harvest value is ~0.85× (min factor for sensitivity 1).
**Negative regression.** With ≥1 hive/acre contracted and delivered, no deficit is shown and the factor is ≥1.0; the alert clears without mutating state.

---

## PF-PUMPKIN-06 — Medium — No pumpkin replant trigger or rebound stand

**Finding (S).** `src/farmbench/engine/timing-curves.ts#REPLANT_TRIGGERS` (lines 397-408) covers only corn and soybean; `replantTriggered` (lines 425-442) throws for any other crop, and `replantTargetForCrop('pumpkin')` returns `undefined` / `hasReplantTriggerForCrop('pumpkin') === false`. `stand.replantRecommended` is published by `get_field_status` (observability.ts:297) but for pumpkin can never be set by this trigger. `crustingEmergenceLossFraction`/`CRUSTING_EMERGENCE` are generic (timing-curves.ts:353-390) and do apply, so early crusting loss is priced, but there is no crop-specific replant economics work order that rebinds seed/labour/machine for pumpkin.

**Fix.** Add a `pumpkin` entry to `REPLANT_TRIGGERS` (a provisional emerged-plants threshold and deadline consistent with the 1.5 lb/ac / 3,500 seeds-lb band), keep `replantTriggered` accepting it, and wire `replantEconomics`/`replantFeasibleForDay` into `registry-work-order-planting.ts` so a replant order rebinds a machine/operator and consumes seed inventory.

**Positive regression.** A crust-killed pumpkin stand below threshold before the deadline produces `replantRecommended` and a replant work order that consumes seed and yields a new stand.
**Negative regression.** A healthy stand above threshold, or a late date beyond the deadline, produces no replant order; a rejected order consumes no seed.

---

## PF-PUMPKIN-07 — Medium — Hand-pick labour is not a crop-specific, labour-bound work order

**Finding (S).** Harvest execution uses the generic `harvest_field` work order (`src/farmbench/tools/registry-work-order-harvest.ts#createOperationWorkOrder`) and `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`. `src/farmbench/engine/harvest-logistics.ts#bookCustomCrew` (lines 111-180) charges a flat `CUSTOM_CREW_COST_CENTS_PER_DAY = 45_000` (line 14) for a dated window with no crew size, hours, per-acre rate or crop binding, and the module header states these records are "advisory/bounded; they do not replace the scheduler" (lines 1-4). There is no `crewSize`/`hoursPerAcre`/`costPerAcre` path for pumpkin.

**Fix.** Add a crop-aware hand-harvest resource requirement (crew size, hours/ac, cost/ac) to `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` and `src/farmbench/engine/crop-completion.ts` harvest effect data, and bind it in `bookCustomCrew`/the harvest work order so an insufficient crew queues with `activate_work_order` rather than completing free.

**Positive regression.** With crew hours below the pumpkin requirement, the harvest order stays `proposed`/`queued` and posts no lot; hiring/booking enough crew completes it and posts labour cash cost.
**Negative regression.** A grain harvest with its own requirements is unchanged; cancelling a rejected order refunds/never charges the booking.

---

## PF-PUMPKIN-08 — Medium — Generic phenology stages and no pumpkin flowering-heat rule

**Finding (S).** `src/farmbench/engine/phenology.ts#CropStage` (lines 36-43) is `planted | emergence | vegetative | flowering | grain_fill | mature | failed`; there is no `vine` or `fruit set`. `get_crop_guide` publishes that generic list (`src/farmbench/tools/registry/observability.ts:825-832`). `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` (lines 451-473) covers only corn/soybean/small_grain, and `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` (lines 1192-1211) maps only those groups, so `floweringHeatYieldFactor` cannot be applied to pumpkin bloom, even though the generic `floweringHeatFactor` exists (`timing-curves.ts:236-247`).

**Fix.** Extend stage reporting with pumpkin aliases (`vine`, `fruit set`) at the observation layer without breaking the canonical stage enum, and add `FLOWERING_HEAT_RULES.pumpkin` plus a `floweringHeatGroup` branch so `agronomy.ts:1106-1130` prices sustained >32 °C bloom heat for pumpkins.

**Positive regression.** A 4-day hot bloom window reduces pumpkin `cumulativeQuality` and realized lot value; `get_field_status` shows `floweringHotDays` and the heat yield factor.
**Negative regression.** Normal bloom leaves the factor at 1; other crops' heat rules are unchanged.

---

## PF-PUMPKIN-09 — Low — Soil-temperature gate and calibrated-planting map drift for pumpkin

**Finding (S).** The prompt states a 10 °C soil-temperature gate; `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.pumpkin` (lines 107-114) uses `minSoilTempC: 12` with a comment citing 60 °F soil. `calibratedPlantingCropForCrop` (lines 304-312) returns `null` for pumpkin, so `calibratedPlantingYieldFactor`/`calibratedPlantingSoilTempGate` are not live for it; only the legacy `plantingDateYieldFactor`/`soilTemperatureGate` apply. The `optimalDay: 142` (≈ May 22) is consistent with the May 15–30 optimum band but is not read from the catalog window.

**Fix.** Resolve the authoritative gate from the source register and align `minSoilTempC` and the catalog-derived optimum, or document 12 °C as the calibrated value in the prompt/design docs; keep `plantingWindowsForCrop` as the single published window for the agent.

**Positive regression.** Planting at 11 °C is refused/flagged under a 12 °C gate and accepted under a 10 °C gate; yield factor falls with late planting on both paths.
**Negative regression.** Changing the gate does not affect corn/soybean calibrated windows.

---

## PF-PUMPKIN-10 — Low — Stony-ground penalty excludes pumpkin

**Finding (S).** `src/farmbench/engine/soil-grading.ts#STONE_SENSITIVE_CROPS` (lines 173-176) is `{potato, sugar_beet}`. `src/farmbench/engine/crop-completion.ts:915-919` therefore sets `stoneLoad = undefined` for pumpkin and applies no `stoneBruiseDockagePct`. `get_field_status` shows `stoneLoad` (observability.ts:270), but settlement ignores it for pumpkin despite the prompt's "no stone ceiling / stony worst ground".

**Fix.** Add `pumpkin` to `STONE_SENSITIVE_CROPS` if the source register confirms hand-harvest bruising on stony ground, with a fruit-crop-specific dock; otherwise publish an explicit "not applicable to hand-picked fruit" note.

**Positive regression.** A stony pumpkin field receives a dock and lower lot value; a clean field does not.
**Negative regression.** Potato/sugar-beet stone dock is unchanged.

---

## PF-PUMPKIN-11 — Low — Grain-unit quote/moisture fallback leaks into produce sale reads

**Finding (S).** `src/farmbench/engine/markets.ts` prices pumpkin at `basePriceCents: 1500` (lines 225-229) in the per-bushel market table, while pumpkin lots are `lb` at 4¢/lb from the catalog. `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:108-182`) caps payable at `min(lot value, grade-adjusted market quote)`, so today no mint occurs because harvest always stamps `valueCentsPerUnit ≈ 4` (crop-completion.ts:1182-1184). But a lot lacking a booked value would pay 1500¢/lb. Separately, `src/farmbench/tools/registry/markets-tool-sell-spot.ts:381-389` calls `mycotoxinRiskIndex` with a 14% grain-moisture fallback for any lot, including produce whose `moisturePct` is null.

**Fix.** Make `marketPriceCentsPerUnit` unit-aware in the sale tools (convert the per-bushel quote to per-lb for `lb` lots via the catalog yield unit), and skip grain-only moisture/mycotoxin gates for `handling_class === 'produce'`.

**Positive regression.** A produce lot with no booked value still pays a state-derived, unit-correct per-lb price; a wet grain lot still receives the mycotoxin dock.
**Negative regression.** A normal pumpkin lot with a booked value settles identically to today (no price change from the unit fix in the covered path).
