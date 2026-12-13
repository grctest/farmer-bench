# Gate 2 — Immediate and stateful

**Gate verdict: PASS for lot/structure/asset/ledger mutations; FAIL for dust-sweep and dryer-condition state.**

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `store_grain`, `manage_storage` (prep_bin, bait, enter_bin, dry_batch, aerate, move, refuel_dryer), `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `repair_structure`, `protect_flood_assets` |
| Registration / availability | [[src/farmbench/tools/registry/storage.ts#storageToolEntries]], [[src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries]] |
| Handler | `store_grain`, `manage_storage`, infrastructure handlers |
| Engine mutation | [[src/farmbench/engine/storage-logistics.ts#transferGrainLot]], [[src/farmbench/engine/drying.ts#dryGrainLot]], [[src/farmbench/engine/infrastructure-assets.ts#applyStorageExplosion]], [[src/farmbench/engine/market-system.ts#createMarketSystem]] Night decay |
| Scheduler/Night caller | Market system Night pass; infrastructure Night pass |
| Persisted state | Lot moisture/quantity/value/grade/`wetHoldingHours`/`storageQuality`/`aerationEquilibriumTargetPct`/grain temperature and humidity; structure condition/`stormDamagePct`/`cause`; infra asset condition/`failed`/due stamps/`lastDustSweep*`; prep stamps; pest population; co-storage risk indexes |
| Observation / alert | `WET_HOLDING_LIMIT`, `SILO_HEATING`, `STORAGE_DUST_WARNING`, `STORAGE_EXPLOSION`, `BIN_ENTRY_DENIED`, `STORAGE_PEST_SPREAD`, due-inspection notices |
| Recovery action | aerate, dry, move, prep/bait, inspect/repair, refuel dryer, dispose, commercial drying |
| Buyer / disposal gate | [[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]], [[src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate]] |
| Ledger / NAV | realized `storage`/`heating` losses against inventory; drying fee/fuel; cleanout; repair |
| Evidence class | source-verified |

## First persisted mutation

Storing a lot stamps `storageStructureId` and a storage-quality record. At Night, `grainNightShrinkLoss` reduces quantity/value, may regrade, updates `storageQuality.storageLossPct`, adds heating loss, and posts realized loss entries. A wet lot also advances its wet-holding clock each phase.

## Failures

- No public action can stamp a dust sweep or service a persisted dryer.
