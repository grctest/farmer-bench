# Gate 7 — Recoverable at real cost

Verdict: **Partial**.

| Recovery | Reachable? | Cost | Symbol | Evidence |
|---|---|---|---|---|
| Aerate | yes (`manage_storage` `aerate`) | fan 120¢/h | `aerateStorage` (`tools/registry/storage.ts:1226`) | source-verified |
| Re-dry | yes (`dry_batch`) | drying fee + fuel (fuel only if dryer exists) | `dryBatch` (`tools/registry/storage.ts:793`) | source-verified |
| Move/isolate | yes (`manage_storage` `move`) | co-storage isolation 500¢ posted once keyed | `moveStorageLot` (`:1393`) | source-verified |
| Prep/bait | yes (`prep_bin`, `bait`) | 2,500¢ prep, 4,000¢ bait | `prepBin` (`:514`), `baitStoragePests` (`engine/storage-logistics.ts:510`) | source-verified |
| Inspect/repair asset | yes | asset repair cost | `repair_infrastructure_asset` (`tools/registry/infrastructure.ts:247`) | source-verified |
| Repair structure | yes, but needs a completed loader construct order | resale-proportional | `repair_structure` (`tools/registry/machinery-repair.ts:407`) | source-verified |
| Clean dust | **no live caller** | `STORAGE_DUST_CLEANUP_COST_CENTS` | `cleanStorageStructure` (`engine/infrastructure-assets.ts:2103`) | source-verified |
| Service dryer | **no live caller** | `DRYER_SERVICE_COST_CENTS` | `serviceDryer` (`engine/infrastructure-assets.ts:2514`) | source-verified |
| Service-adjusted dryer batch | **no live caller** | commercial schedule | `dryerServiceAdjustedBatch` (`engine/infrastructure-assets.ts:2399`) | source-verified |

Grep across `src/farmbench` for `cleanStorageStructure|serviceDryer|dryerServiceAdjustedBatch|authorizeStorageEntry` returns only their definitions. A broken dryer makes `dryBatch` return `DRYER_BROKEN` with `enablingTool: 'repair_dryer'` (`tools/registry/storage.ts:857`), but no `repair_dryer` tool exists. This is finding F1.
