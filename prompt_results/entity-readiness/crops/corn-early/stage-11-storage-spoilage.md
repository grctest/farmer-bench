# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price (`corn_early`)

**Stage verdict:** Fully functional (technical support). With the harvest-side corn-profile alias, a stored `corn_early` lot dries, aerates, rots at night and is regraded into sale price through live helpers. Economic result: not verifiable.

## Evidence matrix

| Material claim | Evidence class | Source symbol / file:line | Result |
|---|---|---|---|
| Inherited corn profile drives drying/safe moisture: 13–15% safe, 4–8¢/bu/pt drying, 1.3–1.4¢/bu/pt shrink | committed-artifact / source-verified | `catalog/data/grain-handling.json:16-23`; `tools/registry/logistics.ts:289, 527, 1083`; `storage.ts:395, 820`; `sell-spot.ts:350-376` | Pass |
| Wet holding clock counts down at harvest; `advanceWetHoldingClocks` at Night | source-verified | `engine/drying.ts#wetHoldingClockAtHarvest:606`, `#withWetHoldingClockAtHarvest:642`; `engine/storage-logistics.ts#advanceWetHoldingClocks:263`; caller `engine/market-system.ts:233` | Pass |
| `grainNightShrinkLoss` / `binSpoilageLossBu` remove bushels; prep multipliers 0.6/0.45/1.0 | source-verified | `engine/drying.ts#grainNightShrinkLoss:236`; `engine/storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED:150`, `#BIN_PREP_MULTIPLIER_BAITED:152`, `#binSpoilageLossBu:623`; `market-system.ts:306-332, 384-399` | Pass |
| `siloHeatingRisk` fires above ~20% moisture and warm temperature | source-verified | `engine/storage-logistics.ts#siloHeatingRisk:441`; `market-system.ts:336-349`; `drying.ts:699` | Pass |
| `binMixingSpoilageShare` spreads damage after large moisture spread | source-verified | `engine/storage-logistics.ts#binMixingSpoilageShare:595`, `#binMixingSpreadPct:643`; `market-system.ts:309-314` | Pass |
| `mycotoxinRiskIndex ≥ 50` pushes lot to sample grade | source-verified | `engine/drying.ts#mycotoxinRiskIndex:565`, `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD:562`; `sell-spot.ts:381-393`; `bin-entry.ts:51` | Pass |
| `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `dryerBatchFuelGallons`, `aerationEquilibriumMoisturePct`, `grainGradeAfterDrying` live | source-verified | `engine/drying.ts:68, 79, 470, 420, 515`; `engine/crop-quality.ts#grainGradeAfterDrying:889`; callers `storage.ts:416, 434, 562, 888`, `drying.ts:368, 954` | Pass |
| `advanceStoredCropQuality` / `grainGradeAfterStorageDays` run at Night and feed sale price | source-verified | `engine/crop-quality.ts#advanceStoredCropQuality:465`, `#grainGradeAfterStorageDays:900`; caller `agronomy.ts:1365`; sale side `market-system.ts#settlementGradeAfterStorage:363` | Pass |
| Drying is dry-matter conserving; shrink 1.3–1.4¢/bu/pt | source-verified | `engine/drying.ts#estimateDrying:96-127`; `engine/elevator.ts#elevatorScaleShrink`; `sell-spot.ts:363-376` | Pass |
| Bin-entry safety gate exists rather than a free action | source-verified | `engine/bin-entry.ts#performBinEntry:61-109`; `engine/drying.ts#binEntryAllowed:740`; `storage.ts:1229` | Pass |
| Fresh-for-180-day bin prep and multipliers | committed-artifact / source-verified | `engine/storage-logistics.ts#binPrepSpoilageMultiplier:173`; prep constants `:150-152` | Pass |

## Full trace

**Public tool / action + exact schema.** `manage_storage` / `enter_bin` (operations/storage domains) accept `lotId`/`lot_id`, `structureId`, `oxygenPct`, `crustedGrain`, `harnessUsed`, `standbyObserver` for the safety gate (`engine/bin-entry.ts:75-84`). `dry_grain` / `plan_dryer_batch` (storage, generated closed schema) accept `lotId`, `targetMoisturePct`, `rateCentsPerBu`, `hours` (`storage.ts:416, 888`). `aerate_grain` (storage) accepts `lotId`, `airTemperatureC`, `relativeHumidityPct`, `hours` (`drying.ts#aerateGrainLot:892`). `manage_harvest` / `set_straw_fate` and `get_bin_status` publish storage state.

**Registration / availability predicate.** Registered once in `storage`/`logistics`/`operations` groups (`lat.md/tool-catalog.md:29`); bin-entry gate runs on every `enter_bin` caller (`bin-entry.ts:61`). No hidden `corn_early` profile gate at storage tools: lookups use `profile.crop_id === crop || profile.crop_id === marketCrop(crop)` (`logistics.ts:289, 527, 1083`; `storage.ts:395, 820`).

**Handler.** `performBinEntry` evaluates `binEntryAllowed`, computes dust-fire risk and records the entry (`bin-entry.ts:75-109`). `dryGrainLot` uses `estimateDrying` and `grainGradeAfterDrying` (`drying.ts:335-379`); `planDryerBatch` sizes hours/fuel (`drying.ts:470-514`).

**Engine mutation.** Lot `quantity`/`valueCents`/`grade`/`moisturePct`/`storageQuality`/`wetHoldingHours` updated; structure occupancy and prep state stored; ledger posts storage shrink (`market-system.ts:384-399`) and drying energy/expense (`storage.ts` handlers).

**Scheduler / Night caller.** `createMarketSystem` night pass advances wet holding clocks and shrink (`market-system.ts:233-399`); `createAgronomySystem` night pass calls `advanceStoredCropQuality` (`agronomy.ts:1365`); `runNightDomainPasses` covers owner-only farms (`lat.md/machinery-labor.md:23`).

**Persisted state + invariants.** Inventory lots, structure state and prep records hashed; `assertStateInvariants` checks safe-integer quantities and bounded storage seams (`invariants.ts:89`).

**Observation / alert.** `get_field_status` shows bin/drainage state; lot readers show moisture, grade, storage loss, silo-heating notices; `grainStorageRiskReadout`/`preSaleStorageRiskView` (`drying.ts:673, 730`) surface risks; `manage_work_windows` publishes work conditions.

**Ledger / NAV settlement.** `settledLotPriceCents` at sale caps book value at the graded market quote (`market-sale-paths.ts:108`); sample/downgraded grades earn less cash; scoring prices inventory lots in NAV (`engine/scoring.ts#computeDetailedNav`). Storage shrink posts an inventory/storage ledger pair (`market-system.ts:384-399`).

**Exact source symbols.** `engine/drying.ts#estimateDrying:79`, `#grainNightShrinkLoss:236`, `#mycotoxinRiskIndex:565`, `#wetHoldingClockAtHarvest:606`, `#binEntryAllowed:740`; `engine/storage-logistics.ts#siloHeatingRisk:441`, `#binMixingSpoilageShare:595`, `#advanceWetHoldingClocks:263`; `engine/crop-quality.ts#advanceStoredCropQuality:465`, `#grainGradeAfterStorageDays:900`; `engine/market-system.ts:233-399`; `engine/bin-entry.ts#performBinEntry:61`.

**Gate assessment.** All seven gates Pass at source level; repeatability not probed.
