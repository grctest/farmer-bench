# Stage 1 - Identity, catalog and acquisition

Verdict: **Partially functional** (source-verified). Findings RC-01, RC-08.

## Claim under test

The store is created by `build_root_storage` or `storage.ts` as `ROOT-STORAGE-n` or `ROOT-STORE-n`, not by buying a catalog machine. Each creation path produces one unique, stable id; `storageToolEntries` exposes both build and load in the storage domain with provider-visible schemas; the build debits real cash and owner hours; repeat builds cannot mint duplicate ids or free capacity; the two prefixes are not competing aliases; inventory and occupancy start from persisted truth.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Id allocator | `src/farmbench/engine/storage-logistics.ts#nextRootStructureId` 220-233 scans both `ROOT-STORAGE-n` and `ROOT-STORE-n` and returns `ROOT-STORAGE-<first free>` - the prefixes share one sequence space, not two aliases | source-verified |
| Build handler | `src/farmbench/tools/registry/operations.ts` 527-625: unit must be cwt/t/short_ton, capacity positive, `rootStoreBuildQuoteCents` (calibrated band), `INSUFFICIENT_CASH`, 16 h owner cap, `ROOT_STORE_BUILD_OWNER_HOURS` 4, `DUPLICATE_ID` across all structures, one `structures`/`cash` ledger post via `fundRootStore` | source-verified |
| Auto-create on load | `src/farmbench/tools/registry/storage.ts#store_root_crop` 2793+ calls `findOrCreateRootStructure` (444-545) when no structure id is given: finds a same-unit structure with room, else creates one at `max(1000, 2x lot)` cwt, charges the same quote and 4 owner hours | source-verified |
| Load tool | `storage.ts#storageToolEntries` `store_root_crop` (order 26.5, domain `storage`) | source-verified |
| Occupancy from state | `rootOccupancyCwt` (`storage-logistics.ts` 261-280) reads persisted inventory/structure ids | source-verified |
| Duplicate guard | `build_root_storage` `DUPLICATE_ID`; `findOrCreateRootStructure` reuses an existing structure when it fits | source-verified |

## RC-01 (Medium): the build action is registered in the operations domain, not storage

`build_root_storage` lives at `src/farmbench/tools/registry/operations.ts` 527 under `domain: 'operations'`, while `storageToolEntries` (`src/farmbench/tools/registry/storage.ts`) exposes only the load/configure/entry actions. The prompt requires both build and load in the storage domain. The tool is provider-visible and works, so this is map/domain drift and agent friction rather than a dead path.

Fix: move the entry into `storageToolEntries` (or add a thin storage-domain alias with one registration) and update the tool catalog. Positive regression: the storage domain lists both `build_root_storage` and `store_root_crop`. Negative: no duplicate registration of the same action in two domains.

## RC-08 (Low): an explicit structure id is unconstrained

`build_root_storage` accepts `structureId` (operations.ts 580-587) and only checks that no structure uses it. An agent can name a cellar `silo` (which is an infrastructure asset id) or any non-root id; `nextRootStructureId` only avoids the two root prefixes. This can later confuse id-keyed lookups (`failedStorageSpoilageFactor(state, structureId)` treats the id as an asset id when unlinked).

Fix: when an explicit id is supplied, require the `ROOT-STORAGE-`/`ROOT-STORE-` prefix and no collision with infrastructure asset ids; otherwise allocate via `nextRootStructureId`. Positive regression: `ROOT-STORE-7` is accepted. Negative: `silo` is refused with `VALIDATION_ERROR`.
