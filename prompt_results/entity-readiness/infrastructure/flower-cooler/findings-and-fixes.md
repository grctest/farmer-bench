# Findings and fixes — flower cooler

All findings **source-verified**; none runtime-probed. Overall: 1 Critical, 3 High, 1 Medium, 0 Low.

## F-C1 [Critical] No `flower_cooler` asset kind, structure or bunch-capacity field

**Evidence (source-verified).** `INFRASTRUCTURE_ASSET_KINDS` (infrastructure-assets.ts:134-147) is a closed list of 12 kinds with no cooler; `addInfrastructureAsset` rejects unknown kinds (:253-255) and `assertInfrastructureState` validates against the same list (:1306-1312). `STRUCTURES` (scenario.ts:83-130) has no cold store and `StructureState` (state/storage-state.ts:5-30) has no bunch-capacity field.

**Fix (exact file/symbol).** Add `'flower_cooler'` to `INFRASTRUCTURE_ASSET_KINDS` (infrastructure-assets.ts:134), add `infrastructureDueDay` and `infrastructureRegistrationCostCents` cases (infrastructure-service.ts:36-80), add a cooler row with `capacityUnit:'bunch'` in `STRUCTURES` (scenario.ts:83) and a `bunchCapacity` field in `StructureState` (state/storage-state.ts).

**Regression scenarios.** Positive: register a uniquely identified cooler with condition 100 and a published bunch capacity; invariant check passes. Negative: an unknown kind and a duplicate id are both rejected with no cash/state change.

## F-C2 [High] No bunch-capacity entry gate or over-capacity rejection

**Evidence (source-verified).** `holdFlowers` (tools/registry/storage.ts:1034-1129) validates lot identity/quantity and writes setpoints, then returns OK; it never sums lot bunches against a structure capacity and has no `OVER_CAPACITY` code. `storageCapacityAvailable`/`binEntryAllowed` are bushel/moisture based and not reused (which is correct — but no bunch equivalent exists).

**Fix (exact file/symbol).** In `holdFlowers` (storage.ts:1034) resolve the cooler structure and its `bunchCapacity`, sum already-held bunches, accept only the remaining capacity, and return a specific `COOLER_FULL` code with `enablingTool:'sell_product'` rather than silently accepting or discarding.

**Regression scenarios.** Positive: a half-full cooler accepts only the remaining bunches. Negative: an over-capacity deposit is refused non-destructively and the lot remains unheld.

## F-C3 [High] Cooler is not an enabling tool

**Evidence (source-verified).** `availableToolsForState` (tools/registry.ts) has no cooler precondition; `projectInfrastructureView` (observe-views.ts:1505-1604) has no cooler/capacity/setpoint/load projection; the sale tools (market-channels.ts:933, markets.ts:763, markets-tool-sell-spot.ts:522) consume decayed grade via `settledLotPriceCents` but never require a working cooler.

**Fix (exact file/symbol).** Add a cooler availability predicate in `tools/registry.ts#availableToolsForState` that gates grading/sale of `cut_flowers`/`sunflower_flowers` bunches on a cooler with capacity and `failed !== true`, and add a cooler view to `engine/observe.ts#buildObservation` (via `observe-views.ts`) exposing capacity, setpoints, load, nights held and the next enabling tool.

**Regression scenarios.** Positive: a sale attempt with a failed or absent cooler is refused with a named enabling tool. Negative: a healthy loaded cooler permits the grade-aware sale.

## F-C4 [High] No construction cost, operating cost, NAV or resale

**Evidence (source-verified).** `STRUCTURE_BUILD_SPECS` (infrastructure-assets.ts:207-239) only covers barn/machine_shed; `buildFixedStructure`/`buildGrainBinStructure` (:285-407) have no cooler variant. `holdFlowers` posts no ledger entry (storage.ts:1093-1129). `collectRawSums` (scoring.ts:557-565) and `infrastructureAssetNavValueCents` (scoring-nav-helpers.ts:35-48) have no cooler bucket; `resaleValueAtCondition`/auction paths are machinery/structure based.

**Fix (exact file/symbol).** Add a cooler build spec and a `postLedgerEntry` construction debit in `buildFixedStructure` (infrastructure-assets.ts:285); post energy/labour from persisted cooler setpoints on each Night tick; include the cooler structure in `collectRawSums` (scoring.ts:557) and price resale via `resaleValueAtCondition` (machinery.ts).

**Regression scenarios.** Positive: build -> cash debited once and NAV rises by the cooler's condition-priced basis; a Night holding posts the published energy cost. Negative: a duplicate build or repeated Night does not double-charge.

## F-C5 [Medium] Holding setpoints are per-lot, not a cooler asset with failure/weather path

**Evidence (source-verified).** `holdFlowers` stores `holdingTempC`/`holdingRhPct` on `lot.storageQuality` (storage.ts:1092-1113). Nightly decay reads those values (flower-quality.ts:141-151), but no cooler asset exists to fail, be weather-damaged, or spoil lots faster via `failedStorageSpoilageFactor` (which is grain_bin/silo only, infrastructure-assets.ts:700-719).

**Fix (exact file/symbol).** Move holding setpoints to the cooler `StructureState`/asset and have `advanceFlowerQuality` (flower-quality.ts:134) read the cooler's persisted condition and setpoints; route `applyStructureWeatherDamage` (infrastructure-assets.ts:751) and `failedStorageSpoilageFactor` to the cooler kind.

**Regression scenarios.** Positive: a failed cooler raises decay multiplier and the lot grade falls faster, visible in observation. Negative: repairing the cooler restores the published decay curve without recharging cash.

## F-C6 [Medium] Economic viability not established

**Evidence (source-verified).** No cooler cost/revenue loop exists (F-C4) and no fixed-seed season was run. **Fix:** after F-C1/F-C4, add a seeded 365-day cooler scenario booking construction, energy, repairs, grade preservation and resale. **Regression:** positive — margin reconciles to ledger and preserved grade earns more than a warm hold; negative — omitting the cooler yields lower realized grade price.
