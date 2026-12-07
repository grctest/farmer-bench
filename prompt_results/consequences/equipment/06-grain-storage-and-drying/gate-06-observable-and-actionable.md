# Gate 6 — Observable and actionable

Verdict: **Pass**.

| Alert | Code | Cause/severity/ids/deadline | Enabling tool | Evidence |
|---|---|---|---|---|
| Wet-limit reached | `WET_HOLDING_LIMIT` | lot id + limit hours | manage_storage (via message) | source-verified `engine/market-system.ts:429` |
| Silo heating | `SILO_HEATING` | lot id, realized loss cents | `manage_storage` (`:594`) | source-verified `engine/market-system.ts:591` |
| Pest spread | `STORAGE_PEST_SPREAD` | structure id, population, count | `manage_storage` (`engine/storage-logistics.ts:484`) | source-verified |
| Dust advisory | `STORAGE_DUST_WARNING` | structure id, dust load | `repair_infrastructure_asset` (`engine/infrastructure-assets.ts:3272`) | source-verified |
| Dust refusal | `STORAGE_ENTRY_REFUSED` | structure id, reasons | `repair_infrastructure_asset` (`:2085`) | source-verified |
| Explosion | `STORAGE_EXPLOSION` | structure id, damage, loss | `repair_infrastructure_asset` (`:2349`) | source-verified |
| Heating contagion | `STORAGE_HEATING_CONTAGION` | structure id, warmed count | `manage_storage` (`:2835`) | source-verified |
| Bale combustion | `BALE_COMBUSTION_WARNING` | structure id, wet bale count | `manage_forage` (`:2861`) | source-verified |

Read surfaces: `get_structure_status` (`tools/registry/infrastructure.ts:421`), `get_bin_safety_status` (`:454`), `grainStorageRiskReadout`/`preSaleStorageRiskView` (`engine/drying.ts:1340`, `:1422`).

Caveat: the `STORAGE_ENTRY_REFUSED` notice is only emitted by `authorizeStorageEntry`, which has no live caller (see Gate 7, F2), so the entry-refusal observation never fires in the current tool path.
