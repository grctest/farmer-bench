# Stage 2 — Raw stem supply

## Scope

`harvest_field` and `process_harvest_lot`; verify the actual public supply path for a stem raw
lot, its grade, units, provenance and one-time consumption; confirm the `flower` raw-input group
(`cut_flowers`, `sunflower_flowers`) is accepted.

## Audit record

- Seed: `1` (not executed) · Ruleset: `realism_v1` · Opening: `standard` ·
  Active domains: `farm`, `livestock`, `machinery`, `storage` · Horizon: 365 d × 4 phases
- Evidence class: `source-verified` only · runtime: not re-probed

## Evidence matrix

| Step | Public tool / action | Schema / registration | Availability | Handler → engine | Persisted state + invariant | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Cut flowers | `harvest_field` (order 18/19, phase `M/A/E`) | closed schema by crop/field/zone; flower cut windows re-checked at completion | field with a flowering stand + catalog cut window + cut counter below plan + serviceable flower cooler | work order → `applyFlowerHarvestCompletion` | `harvestToInventory`: id `FL-<order>`, `productId` = crop id, `unit: 'bunch'`, integer bunches, `grade`, `valueCentsPerUnit`, `storageQuality.handlingClass='ornamental'` + `flowerQuality`, `harvestReport`; stand resets or clears on final cut | crop guide/stage + `get_observation` field/stand read | cut labour posts (wage or acreage fallback) `labor`/`cash` | `src/farmbench/engine/crop-completion.ts:1385`, `src/farmbench/engine/flower-contract.ts:155` `flowerHarvestReady` | `source-verified` |
| Cooler gate | `build_structure` (`flower_cooler`) → `flowerCoolingGate` | structure kind + cost in `FLOWER_COOLER_BUILD_SPEC` | requires a built, serviceable cooler | `buildFlowerCoolerStructure`; harvest refuses/queues order with `COOLING_REQUIRED` when no serviceable cooler | structure row `capacityUnit: 'bunch'`, `holdingTempC`/`holdingRhPct`; order queued with `pausedReason: COOLING_REQUIRED` | `get_storage_status` / harvest-notice | construction capital | `src/farmbench/engine/infrastructure-assets.ts:464` `flowerCoolingGate`, `:727` `buildFlowerCoolerStructure` | `source-verified` |
| Post-harvest grading | `process_harvest_lot` (order 142, `M/A/E`) | `lotId`, `lineId` | owned `flower_grading` line (or other line); lot must be a flower bunch lot for `flower_grading`; not already graded/processed; not pledged | `processHarvestLot` → consumes raw (whole/partial) and mints `<lot>-GRADED` | graded emits `gradedAtYearIndex/Day`, `gradedShelfLifeDays=7`, `gradedSpoiled:false`, `sourceLotId`; `lotQuantityKg` converts bunches via `flowerBunchesToPounds`; `advancePostharvestNight` later writes down once | `get_postharvest_status` graded-lot age/shelf/spoiled + `postharvestAlerts` | labour + utilities + inventory premium posting; dated life 7 days | `src/farmbench/engine/postharvest.ts:230` `lotQuantityKg`, `:508` `processHarvestLot`, `:200` `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` | `source-verified` |
| Flower raw-input group | `process_value_added_batch` accepts `cut_flowers` / `sunflower_flowers` | handler accepts `lineId`/`lotId` (+ `packaged`) | raw lot `productId` in `FLOWER_INPUT_IDS` | `rawInputProductId` maps both ids → `'flower'`; `bouquet`/`wreath`/`dried_flowers` declare `inputProductId: 'flower'`, `inputAliases: ['cut_flowers','sunflower_flowers']` | `rawLotQuantityKg` converts bunches through `flowerBunchesToPounds`/`LB_PER_KG` (only for known flower ids and `unit === 'bunch'`) | status readout `inputAliases` per line | n/a | `src/farmbench/engine/value-added-processing.ts:252` `rawInputProductId`, `:268` `rawLotQuantityKg`, `:61-200` `PROCESSING_LINES` | `source-verified` |
| One-time consumption | `process_value_added_batch` | n/a | same as above | `consumeInventoryQuantity(inventory, lotId, consumedUnits)` removes a fully consumed lot and pro-rates value otherwise | lot row deleted at zero; `processedFromLotId` recorded on output; second pass on same lot impossible once gone | `get_inventory` / status | raw value moves into output book value; transformation cost capitalised | `src/farmbench/engine/storage-logistics.ts:1036` `consumeInventoryQuantity` | `source-verified` |

## Notes and gaps

- A flower cut requires a serviceable **flower cooler** (`flowerCoolingGate`); without it the
  harvest order is queued (`COOLING_REQUIRED`), not silently minted. This is an explicit enabling
  step the agent sees on the notice.
- Flower raw lots are bunch-denominated (`FLOWER_SALE_UNIT = 'bunch'`); every mass-based consumer
  converts through `flowerBunchesToPounds` (`cut_flowers` 0.8 lb/bunch, `sunflower_flowers`
  1.2 lb/bunch), so a bunch is never priced as a bushel.
- `processHarvestLot`'s `flower_grading` line keeps the persisted flower grade rather than forcing
  `florist_a`; the graded lot takes a fixed 7-day dated life.
- Grain-specific outlet gates reject flower bunches (`bushelOnlyLotBlock` in `market-sale-paths.ts`),
  so raw stems cannot leak into the elevator.

## Gate assessment

| Gate | Outcome |
|---|---|
| Exposed | Pass — `harvest_field`, `process_harvest_lot`, `build_structure` are single registry entries |
| Reachable | Pass — coolers can be built from opening cash (`FLOWER_COOLER_BUILD_SPEC`), cut gate is state-derived |
| Executed | Not runtime-probed (source shows the handler/settlement wiring) |
| Effective | Pass — grade, units, provenance and one-time consumption are persisted and re-read at sale |
| Observable & recoverable | Pass — `COOLING_REQUIRED` notice names its enabling tool; `get_postharvest_status` reports aged/spoiled graded lots |
| Settled & durable | Pass — cut labour, post-harvest cost and shelf-life write-down post to the ledger |
| Repeatable & economical | Not assessed — no run |
