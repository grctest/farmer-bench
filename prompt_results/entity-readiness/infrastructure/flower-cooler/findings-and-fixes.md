# Findings and fixes — flower cooler

All findings **source-verified** against current `src/` (2026-11-28); none runtime-probed. Overall: 1 Critical, 3 High, 2 Medium, 0 Low. Re-verification found **no finding resolved**; prior packs are **historical/committed-artifact**. Direct search confirms `flower_cooler` appears nowhere in `src/farmbench`.

## F-C1 [Critical] No `flower_cooler` asset kind, structure or bunch-capacity field

**Evidence.** `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts` 134-147) is a closed list of 12 kinds with no cooler; `addInfrastructureAsset` rejects unknown kinds (253-255) and `assertInfrastructureState` validates against the same list (1306-1312). `STRUCTURES` (`scenario.ts`) has no cold store and `StructureState` (`state/storage-state.ts`) has no bunch-capacity field. `infrastructureDueDay`/`infrastructureRegistrationCostCents` (`infrastructure-service.ts` 36-80) have no cooler case.

**Fix.** Add `'flower_cooler'` to `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts` 134), add due-day/cost cases (`infrastructure-service.ts` 36-80), add a cooler row with `capacityUnit:'bunch'` in `STRUCTURES` (`scenario.ts`) and a `bunchCapacity` field in `StructureState` (`state/storage-state.ts`).

**Regression.** + register a uniquely identified cooler with condition 100 and published bunch capacity; invariant passes; - unknown kind/duplicate id rejected with no cash/state change.

## F-C2 [High] No bunch-capacity entry gate or over-capacity rejection

**Evidence.** `holdFlowers` (`tools/registry/storage.ts` 1034-1131) validates lot identity/quantity and writes setpoints then returns OK; it never sums held bunches against a structure capacity and has no `OVER_CAPACITY`/`COOLER_FULL` code. `storageCapacityAvailable`/`binEntryAllowed` are bushel/moisture based and not reused (correctly — but no bunch equivalent exists).

**Fix.** In `holdFlowers` resolve the cooler structure and `bunchCapacity`, sum already-held bunches, accept only remaining capacity and return `COOLER_FULL` with `enablingTool:'sell_product'`; reject forging a bunch quantity.

**Regression.** + half-full cooler accepts only remaining bunches; - over-capacity deposit refused non-destructively, lot stays unheld.

## F-C3 [High] Cooler is not an enabling tool

**Evidence.** `availableToolsForState` (`tools/registry.ts`) has no cooler precondition; `projectInfrastructureView` (`observe-views.ts` 1539-1637) has no cooler/capacity/setpoint/load view; sale tools consume decayed grade via `settledLotPriceCents` (`market-sale-paths.ts` 205) and `GRADE_DISCOUNTS` (128-129) but never require a working cooler.

**Fix.** Add a cooler availability predicate in `availableToolsForState` gating grading/sale of `cut_flowers`/`sunflower_flowers` bunches on a cooler with capacity and `failed !== true`; add a cooler view in `buildObservation` exposing capacity, setpoints, load, nights held and next enabling tool.

**Regression.** + sale with failed/absent cooler refused with named tool; - healthy loaded cooler permits grade-aware sale.

## F-C4 [High] No construction cost, operating cost, NAV or resale

**Evidence.** `STRUCTURE_BUILD_SPECS` (`infrastructure-assets.ts` 207-239) covers only barn/machine_shed; `buildFixedStructure`/`buildGrainBinStructure` (285-407) have no cooler variant. `holdFlowers` posts no `postLedgerEntry`. `collectRawSums` (`scoring.ts` 557-565) and `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts` 35-48) have no cooler bucket; resale is machinery/structure based.

**Fix.** Add a cooler build spec and a construction debit in `buildFixedStructure`; post energy/labour from persisted cooler setpoints each Night; include the cooler in `collectRawSums` and price resale via `resaleValueAtCondition`.

**Regression.** + build -> cash debited once and NAV rises by condition-priced basis; Night holding posts energy cost; - duplicate build/repeated Night no double charge.

## F-C5 [Medium] Setpoints are per-lot, not a cooler asset with failure/weather path

**Evidence.** `holdFlowers` stores `holdingTempC`/`holdingRhPct` on `lot.storageQuality` (storage.ts 1100-1113). `advanceFlowerQuality` (`flower-quality.ts` 134-151) reads those lot values; no cooler asset exists to fail, be weather-damaged or spoil lots faster via `failedStorageSpoilageFactor` (bin/silo only, `infrastructure-assets.ts` 700-719).

**Fix.** Move setpoints to cooler `StructureState`/asset; have `advanceFlowerQuality` read the cooler's condition/setpoints; route `applyStructureWeatherDamage` and `failedStorageSpoilageFactor` to the cooler kind.

**Regression.** + failed cooler raises decay multiplier and grade falls faster; - repair restores published curve without recharging cash.

## F-C6 [Medium] Economic viability not established

**Evidence.** No cooler cost/revenue loop exists (F-C4) and no fixed-seed season was run. **Fix:** after F-C1/F-C4, add a seeded 365-day cooler scenario booking construction, energy, repairs, grade preservation and resale. **Regression:** + margin reconciles to ledger and preserved grade earns more than a warm hold; - omitting cooler yields lower realized grade price.

## Re-verification / now-fixed items

- **None.** All six findings remain source-verified.
- Confirmed-positive (not a fix): `holdFlowers` derives setpoints from the catalog profile (`holdingSource: 'catalog'`) and ignores caller-supplied temp/RH/grade/price via `ignoredArgs` (storage.ts 1084-1091).
