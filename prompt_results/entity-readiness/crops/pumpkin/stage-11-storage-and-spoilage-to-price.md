# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price (pumpkin)

Verdict: **Not functional** for the documented produce store. Grain-bin/cool-line helpers exist but are not wired to pumpkin lots. Finding IDs: PF-01, PF-04, PF-03.

## Evidence matrix

| Claim | Evidence | Source symbol / file:line | Class |
|---|---|---|---|
| Produce/cool-holding clock exists for pumpkin | Fail | `grain-handling.json:247-268` defines 168–336 h / 10–13 °C / 70–75% RH / chill <10 °C, but no live consumer: `harvestQualityOverlay` gives pumpkin no `storageQuality` (`crop-quality.ts:376-453`), `advanceStoredCropQuality` skips it (`:465-511`) (PF-01) | source-verified |
| `advanceStoredCropQuality` degrades grade over holding window | Partial | live generic monthly shrink (`crop-quality.ts:465-511`) for lots with `storability`, but pumpkin lots never get one; its only caller `agronomy.ts:1365` | source-verified |
| Warm/wet holding accelerates rot; sub-10 °C chilling injury | Fail | no temperature/RH inputs in `advanceStoredCropQuality`; `drying.ts#mycotoxinRiskIndex`/`siloHeatingRisk` are grain moisture/temperature helpers, gated to `bu` lots in sale path (`markets-tool-sell-spot.ts:304-376`) | source-verified |
| `binMixingSpoilageShare` / `siloHeatingRisk` only where applicable | Pass | `storage-logistics.ts#binMixingSpoilageShare:595`, `#siloHeatingRisk:441`; grain/bin-only via `drying.ts:240`, `market-system.ts:233,336` | source-verified |
| Spoilage flows into `settledLotPriceCents` | Fail | no produce loss is persisted, so none reaches lot `valueCents`/`grade`; grain wet-holding does reach value via `market-system.ts:352-354` (PF-01) | source-verified |
| `manage_storage` accepts pumpkin lot | Fail | `tools/registry/storage.ts:871-887` and `:1085-1099` reject `handling_class==='produce'` with `NON_GRAIN_STORAGE_PROFILE`; only `root` redirected to `store_root_crop` | source-verified |
| Postharvest cooling line exists | Partial | `postharvest.ts#POSTHARVEST_LINES`, `buildPostharvestLine`, `processHarvestLot` grade-upgrade with labour/energy — capital line, no per-condition rot/chill (crop-operations.md:51) | source-verified |

## Full trace

- **Public tool/action + exact schema.** `manage_storage action:prep_bin|enter_bin|dry|dry_batch|aerate|move` (`tools/registry/storage.ts:800-806`), `store_root_crop` (root only, `:1348-1355`), `process_harvest_lot` (`crop-animal-expansion.ts`), `build_postharvest_line`.
- **Registration/availability predicate.** `storageToolEntries` at `tools/registry.ts:156`; `cropAnimalExpansionToolEntries` at `:176`; no domain prerequisite for storage.
- **Handler.** `manageStorage.invoke` resolves `grainHandling` profile by `cropId` (`storage.ts:818-821`), returns `NON_GRAIN_STORAGE_PROFILE` for produce (`:871-887`); root path at `:1348+` checks `handling_class==='root'`.
- **Engine mutation.** None for pumpkin store (rejected). Grain: `enter_bin` writes `storageStructureId`/`storageQuality`; `advanceWetHoldingClocks` (`storage-logistics.ts:263`) nightly; `advanceStoredCropQuality` nightly for storable lots (`agronomy.ts:1365`).
- **Scheduler/Night caller.** `market-system.ts:233` `advanceWetHoldingClocks`; `agronomy.ts:1365` `advanceStoredCropQuality`; no produce night path.
- **Persisted state + invariants.** `InventoryLotState.storageQuality` (`state/storage-state.ts:47,61-78`); `assertStorageQuality` (`invariants-sensing-marketing-water.ts:162-186`) validates storability/loss/dates; pumpkin lots have no such record.
- **Observation/alert.** `get_storage_status`/`get_grain_handling_profile` publishes catalog profile (`storage.ts:852-868`); root holding alerts only (`crop-quality.ts:177-236` root holding window). No produce holding alert.
- **Ledger/NAV settlement.** Grain `shrinkageCents` posts in `market-system.ts:352-354`; no pumpkin equivalent. Lot `valueCents` enters NAV (`scoring.ts:454`).
- **Source symbols.** `catalog/data/grain-handling.json:247`; `engine/crop-quality.ts#harvestQualityOverlay:376`, `#advanceStoredCropQuality:465`; `tools/registry/storage.ts:871`; `engine/storage-logistics.ts#binMixingSpoilageShare:595`, `#siloHeatingRisk:441`.
- **Evidence class.** source-verified.
