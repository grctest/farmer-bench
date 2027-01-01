# 05 — Bunch versus pound inventory

## Scope

`harvest_field` for sunflower lots and a stem path for flowers; trace `consumeInventoryQuantity`, `lotQuantityKg`, `harvestedYield`, `isRootWeightUnit`, `rawLotQuantityKg`, and `processHarvestLot`; verify units stay integer and distinct, that the `bunch` flower unit never falls back to `bu`, and that a bunch lot cannot be settled as a pound lot. Record any unit-conversion leak as a finding.

## Context

Seed `--seed 1` (not run); ruleset `standard`; opening `F-001` zones; horizon 365 days. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Check | Tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night | Persisted state & invariants | Observation / alerts | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Flower cut → bunch lot | `harvest_field` (zone-scoped) | `fieldWorkToolEntries`; harvest ready gate | `harvestZone` / `applyFlowerHarvestCompletion` | `harvestToInventory` with `unit: bunch`, `grade: florist_*` | scheduler completion only | lot `unit: 'bunch'`, integer quantity (round), `storageQuality.handlingClass: 'ornamental'` + flower quality snapshot | `flowerLots` in `get_storage_status`; `flower_unit` alert if bushel outlet | cut labour ledger; revenue only on `sell_direct` | `src/farmbench/engine/crop-zones.ts#harvestZone`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | source-verified |
| Integer quantity | harvest completion | n/a | `harvestToInventory` | `quantity = Math.round(harvestedQuantity)` | n/a | safe integer; invariants | lot quantity integer | n/a | `src/farmbench/engine/harvest.ts#harvestToInventory` | source-verified |
| Sunflower → pound lot | `harvest_field` (`crop` from stand) | harvest completion | `applyHarvestCompletion` | lot `unit: 'lb'` (stand `yieldUnit`, catalog 25c/lb) | scheduler | `cropStand.cropId: 'sunflower'`, lot `breedProduct: 'sunflower'` | `get_inventory` shows lb lot | grading/drying ledger | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`; `src/farmbench/catalog/data/crops/sunflower.json` | source-verified |
| No bunch → bu fallback | `sell_spot`, `sign_marketing_contract`, drying, futures | shared bushel-only gate | `bushelOnlyCropBlock` / `bushelOnlyLotBlock` | returns `NON_BUSHEL_LOT` | n/a | n/a | `flower_unit` alert; `get_market_channels` shows bunch capacity | no cash movement | `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` | source-verified |
| Unit mismatch refusal | `sell_direct` (`lotId`, `crop`, `quantity`) | `marketChannelsToolEntries` | `sell_direct` checks `expectedUnit !== lot.unit` → `UNIT_MISMATCH`; also `isFlowerLot && !isFlowerCropId` | refuses before price/ledger | n/a | reads persisted lot unit | returns `UNIT_MISMATCH` with expected/actual | no cash | `src/farmbench/tools/registry/market-channels.ts#sell_direct` | source-verified |
| Consumption quantity | any sale | n/a | `consumeInventoryQuantity` | decrements by sold quantity, deletes empty lots, pro-rates value | n/a | lot quantity/value; invariants | `get_inventory` | pro-rata book value | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | source-verified |
| Root-unit gate isolation | storage/mass | n/a | `isRootWeightUnit('bunch') === false` | none | n/a | no root-store treatment for bunch | none | none | `src/farmbench/engine/storage-logistics.ts#isRootWeightUnit` | source-verified |
| Mass conversion helpers | processing / token reads | n/a | `rawLotQuantityKg` converts bunch via `flowerBunchesToPounds`; `lotQuantityKg` accepts bunch only for flower crop ids | none (read) | n/a | uses `FLOWER_NET_WEIGHT_LB_PER_BUNCH` (0.8/1.2 lb) | value-added capacity reads | packing cost ledger | `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg`; `src/farmbench/engine/postharvest.ts#lotQuantityKg` | source-verified |
| Mass path rejection | `process_harvest_lot` / storage | `valueAddedToolEntries` | mass paths use `bushelOnlyLotBlock`; `flowerLotMassPathRefusal` alias is **uncalled** | refuses | n/a | n/a | notice with `sell_direct` | none | `src/farmbench/engine/flower-enterprise.ts#flowerLotMassPathRefusal` | source-verified — **MXF-05** |
| Yield math | harvest completion | n/a | zoned `zoneHarvestYieldPerAcre` applies 0.97 efficiency and no delay spoilage; whole-field flower path does neither | yield × acres, rounded downstream | n/a | harvest summary `quantity`, `unit` | observation yield limiters | revenue | `src/farmbench/engine/crop-zones.ts#zoneHarvestYieldPerAcre`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`; `src/farmbench/engine/yield.ts#harvestedYield` | source-verified — **MXF-08** |

## Findings

- **MXF-05 (Low):** `flowerLotMassPathRefusal` has zero callers; rejections are enforced via `bushelOnlyLotBlock`.
- **MXF-08 (Low):** zoned flower yield applies 0.97 efficiency while whole-field flower harvest does not (and zoned ignores delay spoilage).
- No unit-conversion leak found: bunch lots are refused at every bushel-only path and cannot be re-labelled as pounds; the bunch unit never falls back to `bu` (`channelSaleUnit` uses the declared `bunch` capacity; `isRootWeightUnit` is false).
- Bunch quantities are rounded to integers in `harvestToInventory`.

## Status

- **Fully functional** for unit separation at source level; two low-severity issues recorded.
- Evidence class: `source-verified` only. Runtime probe: not performed.
- **Remediation (2026-12-31):** implemented and verified — `flowerLotMassPathRefusal` is called by the drying/aeration mass paths (returning `FLOWER_BUNCH_ONLY`), and zoned flower yield no longer applies the 0.97 combine efficiency. The pre-remediation findings above are retained as audit evidence. See `findings-and-fixes.md` Implementation status.

